"""🎚 12/15 후보 7 이어서 — 서버에 scikit-learn 이 없어(k1215_nonlin 에서 확인) A「얕은 나무 묶음」을 numpy 로 직접 만든 것으로 다시.
k1215_nonlin 의 A 와 같은 손잡이(깊이 3 · 150번 · 배움 속도 0.05 · 잎 최소 200개 · L2 1.0) · 재료는 배운 자료의 32등분 구간으로 나눠 가지 치기
(HistGradientBoosting 과 같은 방식 · 빈 값은 따로 한 칸). 채점·몫·손잡이 흔들기·판정 기준은 k1215_nonlin 그대로(코드 공유).
B(재료 2개 구간 표)는 이미 돌렸으므로 건너뜀. 결과: market/lab/k1215_nonlin2.json
"""
import os, sys, types, builtins
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1215_nonlin as K

NB = 32


def gbm_fit(X, y, max_depth=3, max_iter=150, learning_rate=0.05, min_samples_leaf=200, l2_regularization=1.0):
    n, f = X.shape
    edges = []
    Bn = np.empty((n, f), dtype=np.int16)
    for j in range(f):
        x = X[:, j]; ok = ~np.isnan(x)
        e = np.unique(np.nanquantile(x[ok], np.linspace(0, 1, NB + 1)[1:-1])) if ok.sum() > 50 else np.array([])
        edges.append(e); b = np.searchsorted(e, np.where(ok, x, 0), side="right"); b[~ok] = NB   # 빈 값 = 칸 NB
        Bn[:, j] = b
    p0 = np.clip(y.mean(), 1e-4, 1 - 1e-4); F0 = np.log(p0 / (1 - p0)); Fx = np.full(n, F0); trees = []
    lam = l2_regularization
    for _ in range(max_iter):
        p = 1 / (1 + np.exp(-Fx)); g = p - y; h = np.maximum(p * (1 - p), 1e-6)
        tree = []; nodes = [(np.arange(n), 0, 0)]   # (rows, depth, id)
        leaf_val = {}; nid = 1
        while nodes:
            rows, dep, me = nodes.pop()
            G_, H_ = g[rows].sum(), h[rows].sum()
            best = None
            if dep < max_depth and len(rows) >= 2 * min_samples_leaf:
                base = G_ * G_ / (H_ + lam)
                for j in range(f):
                    b = Bn[rows, j]
                    gs = np.bincount(b, g[rows], NB + 1); hs = np.bincount(b, h[rows], NB + 1); cs = np.bincount(b, minlength=NB + 1)
                    # 빈 값 칸은 오른쪽으로 보냄
                    gl, hl, cl = np.cumsum(gs[:NB])[:-1], np.cumsum(hs[:NB])[:-1], np.cumsum(cs[:NB])[:-1]
                    cr = len(rows) - cl
                    okk = (cl >= min_samples_leaf) & (cr >= min_samples_leaf)
                    if not okk.any(): continue
                    gain = gl ** 2 / (hl + lam) + (G_ - gl) ** 2 / (H_ - hl + lam) - base
                    gain[~okk] = -1
                    t = int(np.argmax(gain))
                    if gain[t] > 1e-9 and (best is None or gain[t] > best[0]): best = (gain[t], j, t)
            if best is None:
                leaf_val[me] = -G_ / (H_ + lam) * learning_rate; tree.append((me, None)); continue
            _, j, t = best; left = rows[Bn[rows, j] <= t]; right = rows[Bn[rows, j] > t]
            l_id, r_id = nid, nid + 1; nid += 2
            tree.append((me, (j, t, l_id, r_id)))
            nodes.append((left, dep + 1, l_id)); nodes.append((right, dep + 1, r_id))
        T = {me: sp for me, sp in tree}
        Fx = Fx + _apply(T, leaf_val, Bn)
        trees.append((T, leaf_val))
    return {"F0": F0, "trees": trees, "edges": edges}


def _apply(T, leaf_val, Bn):
    out = np.zeros(len(Bn)); stack = [(np.arange(len(Bn)), 0)]
    while stack:
        rows, me = stack.pop(); sp = T[me]
        if sp is None: out[rows] = leaf_val[me]; continue
        j, t, l, r = sp; b = Bn[rows, j]
        stack.append((rows[b <= t], l)); stack.append((rows[b > t], r))
    return out


def gbm_pred(M, X):
    n, f = X.shape; Bn = np.empty((n, f), dtype=np.int16)
    for j in range(f):
        x = X[:, j]; ok = ~np.isnan(x); b = np.searchsorted(M["edges"][j], np.where(ok, x, 0), side="right"); b[~ok] = NB; Bn[:, j] = b
    Fx = np.full(n, M["F0"])
    for T, lv in M["trees"]: Fx += _apply(T, lv, Bn)
    return 1 / (1 + np.exp(-Fx))


def mk_tree(**kw):
    def make(tr, y):
        m = gbm_fit(tr[K.FE].values.astype(float), y.astype(float), **kw)
        return lambda X: gbm_pred(m, X[K.FE].values.astype(float))
    return make


if __name__ == "__main__":
    sys.modules["sklearn"] = types.SimpleNamespace(__version__="numpy-직접(깊이3 나무 묶음)")
    K.mk_tree = mk_tree; K.POOL = []
    K.open = lambda p, *a, **k: builtins.open(p.replace("k1215_nonlin.json", "k1215_nonlin2.json"), *a, **k)
    K.main()
