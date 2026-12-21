"""🎚 12/21 후보 11 「시대 뒤집힘을 변동성 상태로 쪼개기」
가설(Daniel·Moskowitz 「Momentum Crashes」: 하락장 뒤 변동성이 높을 때 반등이 빠름): 2차 모델(크게 빠진 날만으로 배운 3개월 확률)이
앞(~2014)에서 거꾸로였던 것이 「변동성 상태」가 섞인 탓이라면, 같은 상태 안에서는 앞·뒤 모두 맞아야 한다.
상태 2가지(미리 정함 · 결과 보고 안 바꿈 · 모두 그날까지 아는 값):
  V. VIX 높음 = VIX(하루 늦춤) ≥ 25   (손잡이 20 · 30)
  R. 시장 변동성 높음 = 최근 20일 변동성 ≥ 1년 변동성 × 1.25   (손잡이 ×1.0 · ×1.5)
확률 = 2차와 같은 릿지 로지스틱(재료 33개 · −15%↓ 날로 해마다 다시 배움 · 표본 밖) — 상태별로 다시 배우지 않음(같은 확률을 쪼개서 채점).
채점 = 깊은 날(−20%↓ · 시장마다 5일마다 · 다음 날 종가부터) 3개월(주) · 6개월(참고).
미리 정한 기준:
 점수형 — 「높음」 상태 V 또는 R 안에서 3개월 AUC 앞·뒤 모두 0.55↑ + 높은 5분위 − 낮은 5분위 앞·뒤 10%p↑ · 각 150건↑
   + 손잡이 모두 유지(상태 문턱 2칸 · 채점 문턱 −16·−24%) + 가짜 상태(상태 줄을 2년 넘게 빙 돌려 붙인 것 100벌)가 같은 기준을 넘는 비율 10% 미만.
   (상태를 2개 시험하므로 우연 몫 있음 — 가짜 비교로 보완)
 몫 — 높음 상태에서만 확률 몫(2차 꼴), 그 밖엔 지금 규칙. V·R 중 앞 구간 샤프 이긴 시장 수로 하나 고름 → 뒤에서 ①~④ (앞도 같이 적음)
   + 0 문턱 0.32·0.48 · 상태 문턱 2칸 유지 + 가짜 상태 30벌 중 뒤 기준 통과 비율.
참고 줄: 「낮음」 상태 · 6개월 · −30%↓(지금과 비슷한 장) · 5년 구간 · 단순 점수(k1217_simple3 S3) 상태별.
👻 simple3_shadow.json 에 오늘 줄(k1217_simple3.shadow 그대로).
결과: market/lab/k1221_volstate.json
"""
import json, os, sys, time, datetime as dt
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1130_graded as G, k1130_deep as D, k1215_nonlin as K, k1217_simple3 as S3m

OUT = "market/lab/k1221_volstate.json"
STATES = {"V": {"base": 25.0, "knobs": [20.0, 30.0], "name": "VIX 높음(≥25)"},
          "R": {"base": 1.25, "knobs": [1.0, 1.5], "name": "시장 변동성 높음(20일 ≥ 1년 × 1.25)"}}
NFAKE_S, NFAKE_ST = 100, 30


def state_series(st, thr, ALL):
    """시장마다 날짜 bool Series (값 없음 = False)"""
    out = {}
    for k, F in ALL.items():
        if st == "V":
            v = np.exp(F["g_vix"]) * 20
            out[k] = (v >= thr).fillna(False)
        else:
            out[k] = (F["vr"] + 1 >= thr).fillna(False)
    return out


def to_rows(P, SS):
    m = np.zeros(len(P), bool); kk = P["_k"].values; d = pd.to_datetime(P["_d"].values)
    for k, s in SS.items():
        sel = np.where(kk == k)[0]
        if len(sel): m[sel] = s.reindex(d[sel]).fillna(False).values.astype(bool)
    return m


def sub(p, m):
    q = p.copy(); q[~m] = np.nan; return q


def roll_states(SS, off):
    return {k: pd.Series(np.roll(s.values, off), index=s.index) for k, s in SS.items()}


def main():
    t0 = time.time(); os.makedirs("market/lab", exist_ok=True); rng = np.random.default_rng(1221)
    R = {"at": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"), "split": K.SPLIT,
         "states": {k: v["name"] for k, v in STATES.items()}, "skip": {}}
    PX, M, VOL = {}, {}, {}
    for k, (tks, nm, L) in G.IDX.items():
        try: PX[k], src = G.fetch(tks); VOL[k] = D.fetch_vol([src])
        except Exception as e: R["skip"][k] = str(e)[:120]
    for k, tks in G.MAC.items():
        try: M[k], _ = G.fetch(tks)
        except Exception as e: R["skip"]["거시 " + k] = str(e)[:80]
    ALL = {k: D.extra(G.features(c, PX, M, k), c, VOL.get(k)) for k, c in PX.items()}
    K.HS = {"h63": 63, "h126": 126}
    P = K.pool(ALL); R["pool_rows"] = int(len(P)); R["t_fetch"] = round(time.time() - t0)
    PR = {hk: K.walk_gen(P, hk, K.mk_logit()) for hk in K.HS}
    s3 = K.walk_gen(P, "h63", S3m.mk_simple(S3m.W3))
    s3cal = K.walk_gen(P, "h63", S3m.mk_simple(S3m.W3, cal=True))
    R["all"] = {hk: K.score(P, PR[hk], hk) for hk in K.HS}
    R["t_walk"] = round(time.time() - t0)
    V = {}; RES = {}; MASK = {}
    for st, cfg in STATES.items():
        SS = state_series(st, cfg["base"], ALL); m = to_rows(P, SS); MASK[st] = (SS, m)
        e = P["_e"].values.astype(bool) & (P["dd"].values <= K.EVAL_DD); back = (pd.to_datetime(P["_d"]) >= K.SPLIT).values
        r = {"share_deep": {"front": round(float(m[e & ~back].mean() * 100), 1) if (e & ~back).any() else None,
                            "back": round(float(m[e & back].mean() * 100), 1) if (e & back).any() else None}}
        for lab, mm in (("high", m), ("low", ~m)):
            r[lab] = {"h63": K.score(P, sub(PR["h63"], mm), "h63"), "h126": K.score(P, sub(PR["h126"], mm), "h126"),
                      "deep30": K.score(P, sub(PR["h63"], mm), "h63", th=-0.30), "blocks": K.blocks(P, sub(PR["h63"], mm), "h63"),
                      "s3": K.score(P, sub(s3, mm), "h63")}
        rob = {"dd16": K.ok(K.score(P, sub(PR["h63"], m), "h63", th=-0.16)), "dd24": K.ok(K.score(P, sub(PR["h63"], m), "h63", th=-0.24))}
        kn = {}
        for t in cfg["knobs"]:
            mk = to_rows(P, state_series(st, t, ALL)); tt = K.score(P, sub(PR["h63"], mk), "h63"); kn[str(t)] = tt; rob["thr%s" % t] = K.ok(tt)
        r["knobs"] = kn; r["robust"] = rob
        # 가짜 상태
        n = len(next(iter(SS.values()))); fk = {"pass": 0, "fa": [], "ba": []}
        for i in range(NFAKE_S):
            off = int(rng.integers(504, max(505, n - 504)))
            mf = to_rows(P, roll_states(SS, off)); tf = K.score(P, sub(PR["h63"], mf), "h63")
            fk["pass"] += int(K.ok(tf)); fk["fa"].append((tf.get("front") or {}).get("auc")); fk["ba"].append((tf.get("back") or {}).get("auc"))
        ra = r["high"]["h63"]; fa = [x for x in fk["fa"] if x is not None]; ba = [x for x in fk["ba"] if x is not None]
        r["fake"] = {"n": NFAKE_S, "pass_rate": round(fk["pass"] / NFAKE_S, 2),
                     "front_auc_pct": round(float(np.mean(np.array(fa) < ((ra.get("front") or {}).get("auc") or 0))) * 100) if fa else None,
                     "back_auc_pct": round(float(np.mean(np.array(ba) < ((ra.get("back") or {}).get("auc") or 0))) * 100) if ba else None,
                     "front_auc_med": round(float(np.median(fa)), 3) if fa else None, "back_auc_med": round(float(np.median(ba)), 3) if ba else None}
        sc = bool(K.ok(r["high"]["h63"]) and all(rob.values()) and r["fake"]["pass_rate"] < 0.10)
        r["pass_score"] = sc; V["score_" + st] = {"main": K.ok(r["high"]["h63"]), "robust_all": all(rob.values()), "fake_rate": r["fake"]["pass_rate"], "pass": sc}
        RES[st] = r
    R["state"] = RES; R["t_score"] = round(time.time() - t0)
    # 몫
    ST = {}
    for st in STATES:
        m = MASK[st][1]; sf, of_ = K.strategy(PX, ALL, P, sub(PR["h63"], m), "front"); ST[st] = {"front": sf, "front_ok": of_}
    pick = max(STATES, key=lambda s: ((ST[s]["front"].get("sharpe_wins") or [0, 1])[0], (ST[s]["front"].get("cagr") or [-99])[0]))
    m = MASK[pick][1]; sb, ob = K.strategy(PX, ALL, P, sub(PR["h63"], m), "back")
    ST[pick]["back"], ST[pick]["back_ok"] = sb, ob
    rs = {}
    for lo in (0.32, 0.48):
        rs["lo%s_front" % lo] = K.strategy(PX, ALL, P, sub(PR["h63"], m), "front", lo)[1]
        rs["lo%s_back" % lo] = K.strategy(PX, ALL, P, sub(PR["h63"], m), "back", lo)[1]
    for t in STATES[pick]["knobs"]:
        mk = to_rows(P, state_series(pick, t, ALL))
        rs["thr%s_front" % t] = K.strategy(PX, ALL, P, sub(PR["h63"], mk), "front")[1]
        rs["thr%s_back" % t] = K.strategy(PX, ALL, P, sub(PR["h63"], mk), "back")[1]
    SS = MASK[pick][0]; n = len(next(iter(SS.values()))); fp = 0
    for i in range(NFAKE_ST):
        off = int(rng.integers(504, max(505, n - 504))); mf = to_rows(P, roll_states(SS, off))
        fp += int(K.strategy(PX, ALL, P, sub(PR["h63"], mf), "back")[1])
    R["strategy"] = {"pick": pick, "by_state": ST, "robust": rs, "fake_back_pass_rate": round(fp / NFAKE_ST, 2)}
    st_pass = bool(ST[pick]["front_ok"] and ob and all(rs.values()))
    V["strategy"] = {"pick": pick, "front": ST[pick]["front_ok"], "back": ob, "robust": rs, "fake_back_pass_rate": round(fp / NFAKE_ST, 2), "pass": st_pass}
    V["pass"] = bool(V["score_V"]["pass"] or V["score_R"]["pass"] or st_pass)
    hb = max(((RES[s]["high"]["h63"].get("back") or {}).get("auc") or 0) for s in STATES)
    V["half"] = bool(not V["pass"] and (hb >= 0.55 or ob))
    R["verdict"] = V
    # 오늘
    td = {}; kk = P["_k"].values
    for k, F in ALL.items():
        i = len(F) - 1; d_last = F.index[i]; sel = np.where(kk == k)[0]
        row = {"name": G.IDX[k][1], "last": str(d_last.date()), "dd": round(float(F["dd"].iloc[i] * 100), 1),
               "vix": round(float(np.exp(F["g_vix"].iloc[i]) * 20), 1) if pd.notna(F["g_vix"].iloc[i]) else None,
               "vr": round(float(F["vr"].iloc[i] + 1), 2) if pd.notna(F["vr"].iloc[i]) else None,
               "V_high": bool(MASK["V"][0][k].iloc[i]), "R_high": bool(MASK["R"][0][k].iloc[i])}
        if len(sel) and pd.Timestamp(P["_d"].values[sel[-1]]) == d_last and not np.isnan(PR["h63"][sel[-1]]):
            row["p63"] = round(float(PR["h63"][sel[-1]] * 100))
        td[k] = row
    R["today"] = td
    sh = {}
    try: S3m.shadow(PX, ALL, P, s3cal, sh); R["simple3_shadow"] = sh.get("shadow")
    except Exception as e: R["skip"]["simple3_shadow"] = str(e)[:120]
    R["t_total"] = round(time.time() - t0)
    json.dump(R, open(OUT, "w"), ensure_ascii=False, indent=1, default=str)
    print("skip", R["skip"]); print("verdict", json.dumps(V, ensure_ascii=False, default=str)); print("t", R["t_total"])
    for st in STATES:
        print(st, {lab: {s: (RES[st][lab]["h63"].get(s) or {}).get("auc") for s in ("front", "back")} for lab in ("high", "low")}, RES[st]["fake"])


if __name__ == "__main__":
    main()
