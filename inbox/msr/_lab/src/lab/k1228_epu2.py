"""🎚 12/28 후보 16 다시 — 「나라별 경제정책 불확실성(EPU)」 (12/25 k1225_epu 는 FRED 시간 초과 + 서버에 openpyxl 없음으로 자료 0)
바꾼 것은 「자료 받는 길」뿐 — 점수·채점·손잡이·가짜·몫·판정은 k1225_epu 를 그대로 불러 씀(결과 보기 전에 정한 것 · 안 바꿈):
 ① FRED 가 한 번 시간 초과면 나머지 FRED 는 건너뜀(시간 아끼기)
 ② policyuncertainty.com All_Country_Data.xlsx 를 openpyxl 없이 zip+xml 로 직접 읽음
결과: market/lab/k1228_epu2.json
"""
import os, sys, io, re, zipfile
import xml.etree.ElementTree as ET
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import k1225_epu as E

E.OUT = "market/lab/k1228_epu2.json"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def _col(ref):
    s = re.match(r"[A-Z]+", ref).group(0); n = 0
    for ch in s: n = n * 26 + ord(ch) - 64
    return n - 1


def read_xlsx(raw):
    pd = E.pd
    z = zipfile.ZipFile(io.BytesIO(raw)); names = z.namelist(); ss = []
    if "xl/sharedStrings.xml" in names:
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(NS + "si"):
            ss.append("".join(t.text or "" for t in si.iter(NS + "t")))
    sh = sorted(n for n in names if n.startswith("xl/worksheets/sheet") and n.endswith(".xml"))[0]
    rows = []
    for row in ET.fromstring(z.read(sh)).iter(NS + "row"):
        r = {}
        for c in row.iter(NS + "c"):
            v = c.find(NS + "v"); t = c.get("t")
            if t == "inlineStr":
                val = "".join(x.text or "" for x in c.iter(NS + "t"))
            elif v is None: continue
            elif t == "s": val = ss[int(v.text)]
            else: val = v.text
            r[_col(c.get("r"))] = val
        if r: rows.append(r)
    w = max(max(r) for r in rows) + 1
    grid = [[r.get(i) for i in range(w)] for r in rows]
    hdr = [str(x).strip() if x is not None else "c%d" % i for i, x in enumerate(grid[0])]
    df = pd.DataFrame(grid[1:], columns=hdr)
    for c in df.columns:
        x = pd.to_numeric(df[c], errors="coerce")
        if x.notna().sum() >= 0.5 * len(df): df[c] = x
    return df


try:
    import openpyxl  # noqa
except ImportError:
    _orig_rx = E.pd.read_excel

    def _rx(f, *a, **k):
        raw = f.read() if hasattr(f, "read") else open(f, "rb").read()
        return read_xlsx(raw)
    E.pd.read_excel = _rx

_dead = [False]
_orig_fred = E.fred


def fred2(code):
    if _dead[0]: raise RuntimeError("FRED 건너뜀(앞서 시간 초과)")
    try: return _orig_fred(code)
    except Exception as ex:
        if "timed out" in str(ex).lower() or "timeout" in str(ex).lower(): _dead[0] = True
        raise


E.fred = fred2

if __name__ == "__main__":
    E.main()
