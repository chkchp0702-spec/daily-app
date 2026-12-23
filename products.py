"""🛍️ 상품 — 미래에셋증권이 지금 파는 채권·펀드·ELS 를 모아 archive/x/products.json 으로
   (10/16 사용자: "어플에 새로운 카테고리 … 상품 … 국채 미국채 브라질국채 / 펀드, 사모펀드 / ELS … 미래에셋증권에서 판매하는 이것들을 정리")

자료 (모두 로그인 없이 보이는 미래에셋증권 홈페이지 공개 화면):
  ① 장외채권(원화)   /hks/hks4036/r01.do                      — 국고채·공사채·회사채·신종자본증권 매수금리·세후수익률
  ② 미국채·호주국채  게시판 categoryId=1282 / 2078 최신 「판매정보 안내」 — 판매 종목·시세(수익률), 10년 금리·환율
  ③ 브라질국채      외화채권 안내(/hks/hks4054/v03.do) — 판매 목록 없이 「단순중개」(MAPS·영업점). 환율은 야후 (원/달러 ÷ 헤알/달러)
     만기별 종목·금리: 브라질 재무부 Tesouro Direto 공개 JSON(/o/rentabilidade/investir) + Tesouro Transparente CSV(1년 금리)
  ④b 사모펀드 전체   금융투자협회 전자공시 「기준가격등락률」(공모/사모=사모) XML 서비스 — 1,300여 개. 기준가 1·3·6·12개월 전과 비교해 등락 계산
     (분배금·결산은 반영 못 함 → 화면에 그 설명). 판매사(미래에셋 여부)는 비공개.
  ④ 펀드            /search/getTotalSearch.jsp (펀드검색과 같은 검색) — 공모펀드 전부·기간 수익률·순자산
     사모펀드: 진짜 사모(전문투자자용)는 공개 화면에 없음 → 공개 판매되는 「사모투자재간접형」(사모펀드에 투자하는 공모펀드) 순위
  ⑤ ELS/DLS/ELB     /hks/hks4022/a01.json (청약중 · 최근 청약완료)
숫자는 받은 그대로 — 지어내지 않음. 못 받은 칸은 errors 에 남기고 지난 값을 유지.
"""
import datetime, html, json, os, re, sys, time
import requests

B = "https://securities.miraeasset.com"
OUT = os.path.join("archive", "x", "products.json")
KST = datetime.timezone(datetime.timedelta(hours=9))
S = requests.Session()
S.headers.update({"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128 Safari/537.36",
                  "Accept-Language": "ko-KR,ko;q=0.9"})
ERR = []
PV_NOW = None


def get(path):
    for k in range(3):
        try:
            r = S.get(B + path, timeout=60); r.raise_for_status(); return r
        except Exception as e:
            last = e; time.sleep(3 + 3 * k)
    raise last


def post(path, data, **kw):
    for k in range(3):
        try:
            r = S.post(B + path, data=data, timeout=90, **kw); r.raise_for_status(); return r
        except Exception as e:
            last = e; time.sleep(3 + 3 * k)
    raise last


def strip(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s or ""))).strip()


def num(s):
    try:
        return float(str(s).replace(",", "").replace("%", "").strip())
    except Exception:
        return None


# ───────── ① 장외채권 ─────────
def bond_kind(n):
    if re.search(r"국고채|국민주택|재정증권|물가채", n): return "국채"
    if re.search(r"통안|한국은행", n): return "통안채"
    if re.search(r"조건부|신종|후순위|영구", n): return "신종·후순위"
    if re.search(r"공사|공단|공채|도시철도|지방채|은행채권|산업금융|중소기업은행|수출입|주택금융|예금보험|철도|수자원|토지주택|전력|가스", n): return "공사채·지방채"
    return "회사채"


def krw_bonds():
    t = get("/hks/hks4036/r01.do").text
    body = t[t.find('id="list"'):]
    rows = []
    for m in re.finditer(r'<tr class="[^"]*">(.*?)</tr>\s*<tr>(.*?)</tr>', body, re.S):
        a, b = m.group(1), m.group(2)
        td1 = re.findall(r"<td[^>]*>(.*?)</td>", a, re.S)
        td2 = re.findall(r"<td[^>]*>(.*?)</td>", b, re.S)
        if len(td1) < 6 or len(td2) < 3:
            continue
        nm_m = re.search(r'itemCode=([A-Z0-9]+)">([^<]+)</a>', td1[0])
        if not nm_m:
            continue
        risk = strip(re.search(r"<em>(.*?)</em>", td1[0]).group(1)) if "<em>" in td1[0] else ""
        name = strip(nm_m.group(2))
        rows.append({"code": nm_m.group(1), "name": name, "kind": bond_kind(name), "risk": risk,
                     "yrs": int(num(strip(td1[1])) or 0), "days": int(num(strip(td1[2])) or 0),
                     "issue": strip(td1[3]).replace(".", "-"), "buy": num(strip(td1[4])), "bank": num(strip(td1[5])), "after": num(strip(td1[6])) if len(td1) > 6 else None,
                     "mat": strip(td2[0]).replace(".", "-"), "px": num(strip(td2[1])), "pre": num(strip(td2[2]))})
    if not rows:
        raise RuntimeError("장외채권 표를 못 읽음")
    return rows


# ───────── ② 미국채·호주국채 ─────────
def board_sale(cat):
    t = get(f"/bbs/board/message/list.do?categoryId={cat}").text
    m = re.search(r"view\('(\d+)','(\d+)'\)[^>]*>\s*([^<]*판매정보[^<]*)", t)
    if not m:
        raise RuntimeError(f"게시판 {cat} 판매정보 글 없음")
    mid, no, title = m.group(1), m.group(2), strip(m.group(3))
    v = get(f"/bbs/board/message/view.do?messageId={mid}&messageNumber={no}&messageCategoryId=0&categoryId={cat}").text
    tx = strip(v)
    d = re.search(r"\((\d{4})/(\d{2})/(\d{2})\)", title)
    out = {"title": title, "date": f"{d.group(1)}-{d.group(2)}-{d.group(3)}" if d else None,
           "url": f"{B}/bbs/board/message/view.do?messageId={mid}&messageNumber={no}&messageCategoryId=0&categoryId={cat}", "items": []}
    k = re.search(r"국채 수익률\(10년\)\s*환율정보\s*전일\s*당일\s*전일\s*당일\s*([\d.]+)%?\s*([\d.]+)%?\s*([\d,.]+)\s*([\d,.]+)", tx)
    if k:
        out.update({"y10_prev": num(k.group(1)), "y10": num(k.group(2)), "fx_prev": num(k.group(3)), "fx": num(k.group(4))})
    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", v, re.S)
    for r_ in rows:
        c = [strip(x) for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", r_, re.S)]
        if len(c) >= 8 and re.search(r"국채$", c[0]) and re.match(r"\d{4}-\d{2}-\d{2}", c[5] or ""):
            out["items"].append({"kind": c[0], "name": c[1], "country": c[2], "cur": c[3], "issue": c[4], "mat": c[5],
                                 "cpn": num(c[6]), "ytm": num(c[7])})
    if not out["items"]:
        raise RuntimeError(f"게시판 {cat} 판매 종목 표를 못 읽음")
    return out


def bond_notices():
    t = get("/bbs/board/message/list.do?categoryId=1860").text
    out = []
    for m in re.finditer(r"view\('(\d+)','(\d+)'\)[^>]*>\s*([^<]{3,160})", t):
        title = strip(m.group(3))
        dm = re.findall(r"(\d{4}-\d{2}-\d{2})", t[max(0, m.start() - 400):m.start()])
        dm = dm[-1] if dm else None
        out.append({"title": title, "date": dm,
                    "url": f"{B}/bbs/board/message/view.do?messageId={m.group(1)}&messageNumber={m.group(2)}&messageCategoryId=0&categoryId=1860"})
    return out[:15]


def fx_hist(sym):
    """야후 환율 1년 (브라질 헤알 등) — [[날짜, 값]]"""
    try:
        import yfinance as yf
        h = yf.download(sym, period="1y", interval="1d", progress=False, auto_adjust=False)
        c = h["Close"].dropna()
        if hasattr(c, "columns"):
            c = c.iloc[:, 0]
        return [[d.strftime("%Y-%m-%d"), round(float(v), 4)] for d, v in c.items()]
    except Exception as e:
        ERR.append(f"{sym} 환율: {e}")
        return []


def bm_index():
    """사모 라인업 비교 기준선 KOSPI·KOSDAQ — 10/16 사용자 「금리 수익률 매일 업데이트」 (10/15 사진 값 대신 매일)
       기간: 1일·1주(5거래일)·1·3·6개월·1년(달력) · 연도별 2020~올해"""
    import yfinance as yf
    out = []
    for sym, nm in (("^KS11", "KOSPI"), ("^KQ11", "KOSDAQ")):
        h = yf.download(sym, period="8y", interval="1d", progress=False, auto_adjust=False)
        c = h["Close"].dropna()
        if hasattr(c, "columns"): c = c.iloc[:, 0]
        # 펀드 기준가(D일)는 전날(D−1) 종가로 계산됨 → 비교선도 「오늘 전 마지막 종가」까지만 (오늘 장중 값 제외)
        c = c[[x.date() < datetime.datetime.now(KST).date() for x in c.index]]
        if len(c) < 300: continue
        last, d = float(c.iloc[-1]), c.index[-1]
        def ago(days):
            x = c[c.index <= d - datetime.timedelta(days=days)]
            return round((last / float(x.iloc[-1]) - 1) * 100, 2) if len(x) else None
        o = {"n": nm, "nav": round(last, 2), "asof": d.strftime("%Y-%m-%d"), "d1": round((last / float(c.iloc[-2]) - 1) * 100, 2), "w1": round((last / float(c.iloc[-6]) - 1) * 100, 2),
             "m1": ago(30), "m3": ago(91), "m6": ago(182), "y1": ago(365), "y": {}}
        wl = {}                                   # 주마다 마지막 종가
        for x, v in c.items(): wl[tuple(x.isocalendar()[:2])] = (x.strftime("%Y-%m-%d"), float(v))
        wv = list(wl.values())
        o["wk"] = [[wv[i][0], round((wv[i][1] / wv[i - 1][1] - 1) * 100, 2)] for i in range(max(1, len(wv) - 26), len(wv))]
        cs = c[c.index >= d - datetime.timedelta(days=400)]          # 사모 추정 후보(지수)용 종가 줄
        o["s"] = {"d": [x.strftime("%Y-%m-%d") for x in cs.index], "v": [round(float(v), 2) for v in cs.values]}
        for y in range(2020, d.year + 1):
            e_ = c[c.index.year == y]; p_ = c[c.index.year == y - 1]
            if len(e_) and len(p_): o["y"][str(y)] = round((float(e_.iloc[-1]) / float(p_.iloc[-1]) - 1) * 100, 2)
        out.append(o)
    if not out: raise RuntimeError("지수 없음")
    return out


# ───────── ④ 펀드 ─────────
F_KEEP = {"FDN": "n", "ADMICN": "co", "ZRN_BTYPN": "t", "ZRN_STYPN": "st", "PD_RSK_CLSS": "rk", "HAN_CLAS_NM": "cls",
          "WK1_BNFR": "w1", "M1_BNFR": "m1", "M3_BNFR": "m3", "M6_BNFR": "m6", "M12_BNFR": "y1", "M36_BNFR": "y3", "M60_BNFR": "y5",
          "TFEE": "fee", "SLE_FEE": "sfee", "BSSP_ADPTD": "d", "ESTD": "est", "DUP_DOC_CNT": "nc", "N_BY_YN": "buy", "DMS_FO_DV_CD": "area"}


def funds():
    r = post("/search/getTotalSearch.jsp", {"query": "", "sort": "M3_BNFR", "sort_opt": "DESC", "startCount": "0", "listCount": "3000", "HIGH_RSK_YN": ""})
    t = r.text; t = t[t.index("{"):]
    docs = [d["Field"] for d in json.loads(t)["SearchQueryResult"]["Collection"][0]["DocumentSet"]["Document"]]
    out = []
    for d in docs:
        x = {"c": d.get("DOCID")}
        for k, v in F_KEEP.items():
            val = d.get(k)
            if k.endswith("BNFR") or k in ("TFEE", "SLE_FEE"):
                val = num(val)
                if val is not None and val <= -999:
                    val = None
            x[v] = val
        x["aum"] = round(num(d.get("NASST_SUM")) / 1e8, 1) if num(d.get("NASST_SUM")) else None    # 억원
        x["rk"] = int(x["rk"]) - 10 if x.get("rk") and str(x["rk"]).isdigit() and int(x["rk"]) > 10 else None   # 11→1등급(매우높은위험) … 16→6등급
        x["pv"] = "사모투자재간접" in (x["n"] or "")
        x["est"] = (x.get("est") or "")[:8]
        out.append(x)
    if len(out) < 200:
        raise RuntimeError(f"펀드가 너무 적음 {len(out)}")
    return out


# ───────── ⑤ ELS/DLS/ELB ─────────
TCD = {"1": "ELS", "2": "DLS", "3": "ELB", "4": "DLB"}
UA = {"K2001": "KOSPI200", "NII@NI225": "Nikkei225", "HSI@HSCE": "HSCEI", "SPI@SPX": "S&P500", "STX@SX5E": "EuroStoxx50"}


def els(prgs):
    rows, nk = [], ""
    for _ in range(8):
        r = post("/hks/hks4022/a01.json", {"omkt_drvs_tcd": "0", "dlbr_term_yn": "0", "itm_nm": "", "prgs_scd": prgs, "qry_sort_tp": "0", "qry_sort_sqn": "0", "next_key": nk},
                 headers={"X-Requested-With": "XMLHttpRequest", "Referer": B + "/hks/hks4023/n01_1.do"})
        j = r.json(); rows += j.get("grid01") or []
        if j.get("continueYn") != "1" or len(rows) >= 120:
            break
        nk = (j.get("cts") or [{}])[0].get("next_key", "")
    dt = lambda s: f"{s[:4]}-{s[4:6]}-{s[6:8]}" if s and len(s) == 8 else None
    out = []
    for g in rows:
        out.append({"isin": g.get("itm_no"), "n": g.get("itm_nm"), "t": TCD.get(g.get("omkt_drvs_tcd"), g.get("omkt_drvs_tcd")),
                    "kind": g.get("omkt_drvs_pcd_nm"), "desc": g.get("omkt_drv_desc_cn"), "ua": g.get("uast_cn"),
                    "cpn": num(g.get("omkt_drv_frcs_ern_r")), "loss": num(g.get("max_abl_los_r")), "ki": num(g.get("lwrk_bar_rt")) or None,
                    "pp": num(g.get("pca_grte_r")), "mat": g.get("omkt_drv_exrt_cycl_cn"), "cyc": g.get("omkt_drv_rpy_cycl_cn"),
                    "s": dt(g.get("apy_strt_dt")), "e": dt(g.get("apy_end_dt")), "dl_e": dt(g.get("dlbr_obj_apy_end_dt")) if g.get("dlbr_istu_obj_itm_yn") == "Y" else None,
                    "hi": g.get("hlv_fn_ivst_pd_yn") == "1", "monthly": g.get("munt_cpn_pd_yn") == "1",
                    "amt": round((num(g.get("apy_a")) or 0) / 1e8, 2), "lim": round((num(g.get("ofr_lmt_a")) or 0) / 1e8, 1), "cr": num(g.get("cpt_r")),
                    "risk": g.get("omkt_drvs_risk_gcd"), "cur": g.get("curr_cd"), "online": g.get("onln_apy_abl_yn") == "1",
                    "st": g.get("prgs_stat_nm"), "days": num(g.get("rmnd_dys"))})
    return out


def indiv():
    """개인투자용국채 (미래에셋증권 단독 판매대행) — 이번 달 청약 조건. 공개 json 이 없으면 오류로 남김"""
    out = {}
    for path, data in (("/hks/hks4046/a01.json", {"next_term_tcd": "", "next_bd_intp_tcd": "", "next_itm_no": ""}),
                       ("/hks/hks4046/a06.json", {"pbff_pcd": "08", "apy_fin_tcd": "12"})):
        r = post(path, data, headers={"X-Requested-With": "XMLHttpRequest", "Referer": B + "/hks/hks4046/v01.do"})
        try:
            out[path.split("/")[-1]] = r.json()
        except Exception:
            out[path.split("/")[-1]] = r.text[:500]
    return out


# ───────── ③ 브라질국채 (브라질 재무부 Tesouro Direto — 공개 JSON·CSV) ─────────
TD_KIND = {"Tesouro Prefixado com Juros Semestrais": ("NTN-F", "이표채(6개월마다 이자)"), "Tesouro Prefixado": ("LTN", "할인채(만기에 한 번)"),
           "Tesouro IPCA+ com Juros Semestrais": ("NTN-B", "물가채(IPCA+ · 6개월 이자)"), "Tesouro IPCA+": ("NTN-B Principal", "물가채(IPCA+ · 만기 한 번)"),
           "Tesouro Selic": ("LFT", "변동금리(Selic 연동)")}


def tesouro():
    r = get_url("https://www.tesourodireto.com.br/o/rentabilidade/investir")
    j = r.json()
    out = []
    for grp, lst in j.items():
        for b in lst or []:
            nm = b.get("treasuryBondName") or ""
            base = next((k for k in sorted(TD_KIND, key=len, reverse=True) if nm.startswith(k)), None)
            if not base:
                continue
            rate = b.get("investmentProfitabilityIndexerName") or ""
            m = re.search(r"([\d.,]+)\s*%", rate)
            out.append({"n": nm, "code": TD_KIND[base][0], "kind": TD_KIND[base][1], "base": base, "mat": (b.get("maturityDate") or "")[:10],
                        "rate": rate, "r": float(m.group(1).replace(".", "").replace(",", ".")) if m else None,
                        "px": b.get("unitaryInvestmentValue"), "min": b.get("investmentBondMinimumValue"), "isin": b.get("isinCode"),
                        "asof": (b.get("lastMarketPricingDate") or "")[:16].replace("T", " "), "semi": "Juros Semestrais" in nm})
    if not out:
        raise RuntimeError("Tesouro 목록 비어 있음")
    out.sort(key=lambda x: x["mat"])
    return out


def tesouro_hist():
    """1년 금리 흐름 — Tesouro Transparente CSV (최신이 위, 400일 안까지만 읽음)"""
    import csv, io
    r = S.get("https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv", timeout=180, stream=True)
    r.raise_for_status()
    lim = (datetime.date.today() - datetime.timedelta(days=400))
    want = {"Tesouro Prefixado", "Tesouro Prefixado com Juros Semestrais", "Tesouro IPCA+ com Juros Semestrais"}
    out = {}
    buf = ""
    for chunk in r.iter_content(65536, decode_unicode=False):
        buf += chunk.decode("utf-8", "ignore")
        lines = buf.split("\n"); buf = lines.pop()
        stop = False
        for ln in lines:
            c = ln.strip().split(";")
            if len(c) < 5 or c[0] == "Tipo Titulo":
                continue
            try:
                d = datetime.datetime.strptime(c[2], "%d/%m/%Y").date()
            except Exception:
                continue
            if d < lim:
                stop = True; break
            if c[0] in want:
                key = c[0] + "|" + c[1][-4:]
                out.setdefault(key, {})[d.isoformat()] = float(c[3].replace(",", "."))
        if stop:
            break
    # 만기별로 가장 긴 것 하나씩만 (차트 3개): 할인채 · 이표채 · 물가채
    pick = {}
    for key, ser in out.items():
        typ, yr = key.split("|")
        if len(ser) < 100:
            continue
        if typ not in pick or yr > pick[typ][0]:
            pick[typ] = (yr, ser)
    return {TD_KIND[t][0] + " " + yr: [[d, v] for d, v in sorted(ser.items())] for t, (yr, ser) in pick.items()}


# ───────── 📈 12/23 사용자 「브라질국채 금리·환율 차트는 장기(10년쯤)로」 — 상품·제안서·전망 보고서가 같이 씀 (P["brl_long"]) ─────────
def week_last(pairs):
    """날마다 [[날짜, 값]] → 주마다 마지막 값 (10년 치를 가볍게)"""
    wk = {}
    for d, v in sorted(pairs):
        try:
            y, w, _ = datetime.date.fromisoformat(d).isocalendar()
        except Exception:
            continue
        wk[(y, w)] = [d, v]
    return [wk[k] for k in sorted(wk)]


def drop_spikes(pairs, lim=0.08, win=3):
    """하루만 튀었다 돌아온 값(야후 환율에 가끔 있음)을 뺌 — 앞뒤 가운데값과 lim 넘게 다르면 버림. 마지막 5개는 그대로"""
    out = []
    for i, (d, v) in enumerate(pairs):
        if i >= len(pairs) - 5:
            out.append([d, v]); continue
        w = sorted(x[1] for x in pairs[max(0, i - win):i + win + 1])
        med = w[len(w) // 2]
        if med and abs(v / med - 1) <= lim:
            out.append([d, v])
    return out


def fx_long(sym, years=10):
    """야후 환율 10년(날마다) — [[날짜, 값]]. 못 받으면 예외"""
    import yfinance as yf
    h = yf.download(sym, period=f"{years}y", interval="1d", progress=False, auto_adjust=False)
    c = h["Close"].dropna()
    if hasattr(c, "columns"):
        c = c.iloc[:, 0]
    out = [[d.strftime("%Y-%m-%d"), round(float(v), 4)] for d, v in c.items() if float(v) > 0]
    if len(out) < 150 * years:
        raise RuntimeError(f"{sym} {years}년 자료가 모자람({len(out)}개)")
    return drop_spikes(out)


def tesouro_long(years=10):
    """브라질 장기 국채금리 10년 — Tesouro Transparente CSV 에서 날마다 「가장 만기가 긴 고정금리 이표채(NTN-F)」의 금리를 이어 붙임.
       (한 종목은 10년 기록이 없음 — NTN-F 2037 은 2026-02 에 새로 나옴. 그래서 그때그때 가장 긴 것 = 약 10년물)"""
    r = S.get("https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv", timeout=300, stream=True)
    r.raise_for_status()
    lim = datetime.date.today() - datetime.timedelta(days=365 * years + 10)
    best = {}                      # 날짜 → (만기, 금리)
    buf, older, stop = "", 0, False
    for chunk in r.iter_content(262144, decode_unicode=False):
        buf += chunk.decode("utf-8", "ignore")
        lines = buf.split("\n"); buf = lines.pop()
        for ln in lines:
            c = ln.strip().split(";")
            if len(c) < 5 or c[0] != "Tesouro Prefixado com Juros Semestrais":
                continue
            try:
                d = datetime.datetime.strptime(c[2], "%d/%m/%Y").date()
                m = datetime.datetime.strptime(c[1], "%d/%m/%Y").date()
                v = float(c[3].replace(",", "."))
            except Exception:
                continue
            if d < lim:
                older += 1
                if older > 3000:   # 파일은 최신이 위 — 옛 줄이 한참 이어지면 그만 읽음(순서가 조금 섞여 있어도 안전하게)
                    stop = True; break
                continue
            if v <= 0 or v > 40 or (m - d).days < 365 * 4:
                continue
            k = d.isoformat()
            if k not in best or m > best[k][0]:
                best[k] = (m, v)
        if stop:
            break
    out = [[d, round(best[d][1], 2)] for d in sorted(best)]
    if len(out) < 1200:
        raise RuntimeError(f"브라질 10년 금리 기록이 모자람({len(out)}개)")
    return out


def brl_long(P, old):
    """주마다 한 점 · 10년: 원/헤알 · 헤알/달러 · 브라질 장기 국채금리. 큰 내려받기는 하루 한 번, 마지막 점은 돌 때마다 지금 값으로"""
    today = datetime.datetime.now(KST).strftime("%Y-%m-%d")
    L = dict(old.get("brl_long") or {})
    FXY = 20   # 📈 12/23 사용자 「헤알화 환율은 20년짜리로」 — 환율(원/헤알·헤알/달러)만 20년, 금리는 10년 그대로
    if L.get("built") != today or not L.get("fx") or not L.get("rate") or L.get("fx_years") != FXY:
        ok = True
        try:
            ub, uk = dict(fx_long("BRL=X", FXY)), dict(fx_long("KRW=X", FXY))
            fx = drop_spikes([[d, round(uk[d] / ub[d], 2)] for d in sorted(set(ub) & set(uk)) if ub[d]])
            if len(fx) < 150 * FXY:
                raise RuntimeError(f"원/헤알 {FXY}년 자료가 모자람({len(fx)}개)")
            L["fx"], L["usdbrl"] = week_last(fx), week_last(drop_spikes(sorted([d, v] for d, v in ub.items())))
            L["fx_years"] = FXY
        except Exception as e:
            ok = False; ERR.append(f"브라질 {FXY}년 환율: {str(e)[:160]}")
        try:
            L["rate"] = week_last(tesouro_long())
            L["rate_name"] = "가장 긴 NTN-F"
        except Exception as e:
            ok = False; ERR.append(f"브라질 10년 금리: {str(e)[:160]}")
        if ok:
            L["built"] = today
    # 마지막 점 = 지금 값 (1년 자료의 마지막과 같은 숫자가 되게)
    def tip(key, ser):
        a = L.get(key) or []
        if not a or not ser:
            return
        d, v = ser[-1][0], ser[-1][1]
        if d >= a[-1][0]:
            same = datetime.date.fromisoformat(d).isocalendar()[:2] == datetime.date.fromisoformat(a[-1][0]).isocalendar()[:2]
            L[key] = (a[:-1] if same else a) + [[d, v]]
    B = P.get("brl") or {}
    tip("fx", B.get("fx")); tip("usdbrl", B.get("usdbrl"))
    th = P.get("td_hist") or {}
    nf = sorted(k for k in th if k.startswith("NTN-F"))
    if nf:
        tip("rate", th[nf[-1]])
    return L


def get_url(u):
    for k in range(3):
        try:
            r = S.get(u, timeout=60); r.raise_for_status(); return r
        except Exception as e:
            last = e; time.sleep(3 + 3 * k)
    raise last


# ───────── ④b 사모펀드 전체 (금융투자협회 전자공시 — 기준가격등락률, 공모/사모 구분 = 사모) ─────────
KOFIA = "https://dis.kofia.or.kr/proframeWeb/XMLSERVICES/"


def kofia_q(d, kind=2):
    body = ('<?xml version="1.0" encoding="utf-8"?><message><proframeHeader><pfmAppName>FS-DIS2</pfmAppName><pfmSvcName>DISFundStdPrcRateSO</pfmSvcName>'
            '<pfmFnName>select</pfmFnName></proframeHeader><systemHeader></systemHeader><DISCondFuncDTO>'
            f'<tmpV30>{d}</tmpV30><tmpV3></tmpV3><tmpV4></tmpV4><tmpV5></tmpV5><tmpV7>{kind}</tmpV7><tmpV11></tmpV11><tmpV12></tmpV12><tmpV50></tmpV50><tmpV51></tmpV51>'
            '</DISCondFuncDTO></message>')
    r = S.post(KOFIA, data=body.encode("utf-8"), headers={"Content-Type": "text/xml", "Accept": "text/xml", "Referer": "https://dis.kofia.or.kr/websquare/index.jsp"}, timeout=180)
    r.raise_for_status()
    t = r.text
    g = lambda rec, k: (re.search(rf"<{k}>(.*?)</{k}>", rec) or [None, ""])[1]
    out = {}
    for rec in re.findall(r"<selectMeta>(.*?)</selectMeta>", t, re.S):
        c = g(rec, "tmpV13")
        if not c:
            continue
        out[c] = {"co": html.unescape(g(rec, "tmpV1")), "n": html.unescape(g(rec, "tmpV2")), "t": g(rec, "tmpV3"), "est": g(rec, "tmpV4"),
                  "amt": num(g(rec, "tmpV5")), "nav": num(g(rec, "tmpV6")), "d1": num(g(rec, "tmpV8")), "w1": num(g(rec, "tmpV10")), "m0": num(g(rec, "tmpV12"))}
    return out


def kofia_date(d0, kind=2):
    """그 날짜(또는 그 전 영업일) 중 자료가 있는 날 (kind 2 = 사모, 1 = 공모)"""
    for k in range(7):
        d = d0 - datetime.timedelta(days=k)
        if d.weekday() >= 5:
            continue
        rows = kofia_q(d.strftime("%Y%m%d"), kind)
        if len(rows) > 100:
            return d, rows
    raise RuntimeError(f"금투협 사모 자료 없음 {d0}")


def private_funds():
    S.get("https://dis.kofia.or.kr/", timeout=30)
    today = datetime.datetime.now(KST).date()
    d0, now = kofia_date(today)
    snaps = {}
    for key, back in (("m1", 31), ("m3", 92), ("m6", 183), ("y1", 365)):
        try:
            d, rows = kofia_date(d0 - datetime.timedelta(days=back))
            snaps[key] = (d.isoformat(), rows)
        except Exception as e:
            ERR.append(f"사모 {key}: {e}")
    out = []
    for c, x in now.items():
        row = {"c": c, "co": x["co"], "n": x["n"], "t": x["t"], "est": x["est"], "amt": round((x["amt"] or 0) / 100, 1), "nav": x["nav"], "d1": x["d1"], "w1": x["w1"], "m0": x["m0"]}
        for key, (d, rows) in snaps.items():
            p = rows.get(c)
            row[key] = round((x["nav"] / p["nav"] - 1) * 100, 2) if p and p["nav"] and x["nav"] and p["nav"] > 0 and x["nav"] > 0 else None
        row["tr"] = bool(re.search(r"2종|3종|손익차등", x["n"]))     # 손익차등형 후순위(2종)은 레버리지 — 순위에서 따로
        out.append(row)
    global PV_NOW
    PV_NOW = (d0, now)
    return {"asof": d0.isoformat(), "dates": {k: v[0] for k, v in snaps.items()}, "n": len(out), "items": out}


def pv_from_server():
    """🔒 12/4 보완 — 11/27부터 GitHub 러너에서 금투협(dis.kofia.or.kr) 접속이 막혀 pv_nav·pv_pub·pv_kofia 가 11/26 에 멈춤.
       오라클 서버(도쿄) 실험 칸이 받아 둔 금투협 기준가(archive/mb/market/lab/k1204_kofia.json · 같은 양식의 kofia_srv.json)를 이어 붙임.
       날짜가 이미 있으면 건드리지 않음(직접 받은 값 우선) · 새 날짜만 추가 → 앱 📡 실측·🧮 추정이 다시 움직임"""
    base = os.path.dirname(OUT)
    src = [p for p in ("archive/mb/market/lab/kofia_srv.json", "archive/mb/market/lab/k1204_kofia.json") if os.path.exists(p)]
    J = None
    for p in src:
        try:
            j = json.load(open(p, encoding="utf-8"))
            if j.get("days") and (J is None or max(j["days"]) > max(J["days"])):
                J = j
        except Exception:
            pass
    if not J:
        return "서버 사본 없음"
    added = []
    for kind, name in (("2", "pv_nav.json"), ("1", "pv_pub.json")):
        PATH = os.path.join(base, name)
        try:
            H = json.load(open(PATH, encoding="utf-8"))
        except Exception:
            H = {"d": [], "v": {}}
        by = {d: {c: a[i] for c, a in H.get("v", {}).items() if i < len(a) and a[i] is not None} for i, d in enumerate(H.get("d", []))}
        new = [d for d in sorted(J["days"]) if d not in by and J["days"][d].get(kind)]
        if not new:
            continue
        codes = set(H.get("v", {}))
        for d in new:
            by[d] = J["days"][d][kind]
            codes |= set(by[d]) if kind == "2" else set()
        ds = sorted(by)
        H2 = {"d": ds, "v": {c: [by[d].get(c) for d in ds] for c in sorted(codes)}}
        if "n" in H:
            H2["n"] = H["n"]
        json.dump(H2, open(PATH, "w", encoding="utf-8"), separators=(",", ":"))
        added.append(f"{name} +{len(new)}일({new[-1]})")
    L2 = J.get("last2") or {}
    if L2.get("i"):
        KP = os.path.join(base, "pv_kofia.json")
        try:
            K = json.load(open(KP, encoding="utf-8"))
        except Exception:
            K = {}
        if L2["d"] > (K.get("asof") or ""):
            old = K.get("i") or {}
            K = {"asof": L2["d"], "dates": K.get("dates"), "src": "오라클 서버 사본 " + J.get("at", ""),
                 "i": {c: [v[0], v[1], v[2]] + (old.get(c) or [None] * 5)[3:5] for c, v in L2["i"].items()}}
            json.dump(K, open(KP, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
            added.append(f"pv_kofia {L2['d']}")
    return ", ".join(added) or "새 날짜 없음"


def pv_nav_hist(now_d, now_rows, name="pv_nav.json", kind=2, keep_code=None):
    """📡 10/16 사용자 「엑셀을 믿지 말고 네가 계산해 · 사모펀드 수익률 일주일 단위도 · 자동으로」
       금투협 사모 기준가를 날짜별로 쌓아 둠 → 앱이 1일·1주·1·3·6개월·1년·올해·주간 수익률을 기준가로 직접 계산.
       최근 10영업일은 매일, 그 전 1년은 주마다 하나(그 주 마지막 날). 처음엔 지난 53주를 거꾸로 채움(한 번에 10분까지, 나머지는 다음 회차)."""
    PATH = os.path.join(os.path.dirname(OUT), name)
    try:
        H = json.load(open(PATH, encoding="utf-8"))
    except Exception:
        H = {"d": [], "v": {}}
    by = {}                                   # 날짜 → {코드: 기준가}
    for i, d in enumerate(H.get("d", [])):
        by[d] = {c: a[i] for c, a in H.get("v", {}).items() if i < len(a) and a[i] is not None}
    kc = keep_code or (lambda c, x: True)
    by[now_d.isoformat()] = {c: x["nav"] for c, x in now_rows.items() if x.get("nav") and kc(c, x)}
    names = dict(H.get("n") or {})
    for c, x in now_rows.items():
        if x.get("nav") and kc(c, x) and kind == 1: names[c] = [x.get("n"), x.get("co")]
    wk = lambda d: datetime.date.fromisoformat(d).isocalendar()[:2]
    t0 = time.time(); fri = now_d - datetime.timedelta(days=(now_d.weekday() - 4) % 7)
    for k in range(1, 54):
        t = fri - datetime.timedelta(weeks=k)
        if any(wk(d) == t.isocalendar()[:2] for d in by):
            continue
        if time.time() - t0 > 600:
            break
        try:
            d, rows = kofia_date(t, kind)
            by[d.isoformat()] = {c: x["nav"] for c, x in rows.items() if x.get("nav") and kc(c, x)}
        except Exception as e:
            ERR.append(f"사모 기준가 기록 {t}: {str(e)[:60]}")
    # 10/22 학습: 최근 100일은 매일 기준가를 둠 — 주 1개만 있으면 1주·1개월 시작점이 며칠씩 어긋나
    #   (10/9~10/15 빈칸 때문에 「1주」가 2주로 늘어 추정이 −10%p 넘게 틀렸고, 1·3개월도 사내 표와 3~6%p 차이)
    have = {d for d in by}
    for k in range(1, 101):
        t = now_d - datetime.timedelta(days=k)
        if t.weekday() >= 5 or t.isoformat() in have:
            continue
        if time.time() - t0 > 900:
            break
        try:
            d, rows = kofia_date(t, kind)
            if d.isoformat() not in by:
                by[d.isoformat()] = {c: x["nav"] for c, x in rows.items() if x.get("nav") and kc(c, x)}
            have.add(t.isoformat()); have.add(d.isoformat())
        except Exception as e:
            ERR.append(f"사모 기준가 매일 채우기 {t}: {str(e)[:60]}")
    ds = sorted(d for d in by if d >= (now_d - datetime.timedelta(days=400)).isoformat())
    recent = (now_d - datetime.timedelta(days=100)).isoformat()
    keep, seen = {d for d in ds if d >= recent} | set(ds[-10:]), {}
    for d in ds:                              # 주마다 마지막 날
        seen[wk(d)] = d
    keep |= set(seen.values())
    ds = sorted(keep)
    codes = set(by[ds[-1]])
    H = {"d": ds, "v": {c: [round(by[d][c], 2) if c in by[d] else None for d in ds] for c in sorted(codes)}}
    if kind == 1: H["n"] = {c: names.get(c) for c in codes}
    json.dump(H, open(PATH, "w", encoding="utf-8"), separators=(",", ":"))
    return len(ds)


# ───────── 10/16 3차: 채권 발행 정보(이자 주기) · 브라질 전 종목(ANBIMA) · 펀드 구성(보유 상위) ─────────
def bond_terms(rows):
    """장외채권 상세(/hks/hks4036/v01.do) — 표면금리·이자유형(이표/복리/할인)·이자계산주기·상환방법 → 만기까지 현금흐름 계산용"""
    from concurrent.futures import ThreadPoolExecutor
    def one(r):
        try:
            t = strip(get(f"/hks/hks4036/v01.do?itemCode={r['code']}").text)
            g = lambda lab: (re.search(lab + r"\s+([^\s]+(?:\s개월)?)", t) or [None, None])[1]
            r["cpn"] = num(g("표면금리"))
            r["ctype"] = g("이자유형")
            pm = re.search(r"이자계산주기\s+(\d+)\s*개월", t)
            r["freq"] = int(pm.group(1)) if pm else None
            r["redeem"] = g("상환방법")
            r["btype"] = g("채권종류")
        except Exception as e:
            ERR.append(f"채권상세 {r['code']}: {str(e)[:80]}")
        return r
    with ThreadPoolExecutor(4) as ex:
        return list(ex.map(one, rows))


ANB_KIND = {"LTN": "할인채(만기에 한 번)", "NTN-F": "이표채(연 10% · 6개월마다)", "NTN-B": "물가채(IPCA+ · 6개월마다)", "NTN-C": "물가채(IGP-M+ · 옛 종목)", "LFT": "변동금리(Selic 연동)"}


def anbima():
    """브라질 국채 전 종목 — ANBIMA 유통시장 지표금리 파일 (LTN·NTN-F·NTN-B·NTN-C·LFT). 최근 영업일 파일"""
    for k in range(0, 8):
        d = datetime.datetime.now(KST).date() - datetime.timedelta(days=k)
        try:
            r = S.get(f"https://www.anbima.com.br/informacoes/merc-sec/arqs/ms{d.strftime('%y%m%d')}.txt", timeout=60)
        except Exception:
            continue
        if r.status_code != 200 or len(r.content) < 1000:
            continue
        out = []
        for ln in r.content.decode("latin1").splitlines():
            c = ln.split("@")
            if len(c) < 9 or c[0] not in ANB_KIND:
                continue
            f = lambda v: float(v.replace(",", ".")) if v and v not in ("--", "N/D") else None
            mat = f"{c[4][:4]}-{c[4][4:6]}-{c[4][6:8]}"
            out.append({"code": c[0], "kind": ANB_KIND[c[0]], "mat": mat, "issue": f"{c[3][:4]}-{c[3][4:6]}-{c[3][6:8]}",
                        "buy": f(c[5]), "sell": f(c[6]), "r": f(c[7]), "pu": f(c[8]), "asof": f"{c[1][:4]}-{c[1][4:6]}-{c[1][6:8]}"})
        if out:
            out.sort(key=lambda x: (list(ANB_KIND).index(x["code"]), x["mat"]))
            return out
    raise RuntimeError("ANBIMA 파일 없음 (최근 8일)")


def fund_holdings(funds, old):
    """펀드 구성 — 미래에셋 펀드 상세의 보유 상위 종목(/hks/hks4116/a09.json). 월 1회 바뀌는 자료라 하루 한 번(아침)만 새로, 나머지는 지난 값"""
    from concurrent.futures import ThreadPoolExecutor
    hh = datetime.datetime.now(KST).hour
    if old and old.get("asof") == datetime.datetime.now(KST).strftime("%Y-%m-%d") or (old and not (6 <= hh <= 9) and old.get("items")):
        return old
    pick = [f["c"] for f in funds if (f.get("aum") or 0) >= 10 or f.get("pv")]
    items, fails = {}, 0
    def one(c):
        try:
            r = post("/hks/hks4116/a09.json", {"itm_no": c, "drvs_yn": "0", "stk_yn": "1", "liqt_yn": "1", "bd_yn": "1"}, headers={"X-Requested-With": "XMLHttpRequest", "Referer": B + "/hks/hks4116/p11.do?fd_cd=" + c})
            j = r.json()
            g = j.get("grid01") or []
            if not g:
                return c, None
            return c, {"d": j.get("bas_dt"), "h": [[x.get("itm_bztp_nm", "").strip(), round(num(x.get("fd_wtrt")) or 0, 2), x.get("ast_tp_nm") or "", x.get("mkt_tcd_nm") or ""] for x in g[:15]]}
        except Exception:
            return c, False
    with ThreadPoolExecutor(6) as ex:
        for c, v in ex.map(one, pick):
            if v is False:
                fails += 1
            elif v:
                items[c] = v
    if fails > len(pick) * 0.3 and old:
        raise RuntimeError(f"펀드 구성 실패 {fails}/{len(pick)}")
    return {"asof": datetime.datetime.now(KST).strftime("%Y-%m-%d"), "n": len(items), "items": items}


# ───────── ②b 미국채 전 종목 (10/16 사용자 「미국채 종류 훨씬 더 많을껴 다 찾고」) ─────────
# 미국 재무부 공개 자료만: ① Fiscal Data MSPD 표3(시장성 국채 전 종목 · 월말) ② 재무부 일일 수익률 곡선(명목·실질 par yield)
# 개별 종목 시세(FedInvest)는 클라우드에서 막혀 있어서, 수익률은 그날 곡선을 만기에 맞춰 끼워 넣은 「추정」 — 화면에 그렇게 표시.
FD = "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/debt/mspd/mspd_table_3_market"
TEN = {"1 Mo": 1/12, "1.5 Month": 1.5/12, "2 Mo": 2/12, "3 Mo": .25, "4 Mo": 4/12, "6 Mo": .5, "1 Yr": 1, "2 Yr": 2, "3 Yr": 3, "5 Yr": 5, "7 Yr": 7, "10 Yr": 10, "20 Yr": 20, "30 Yr": 30,
       "5 YR": 5, "7 YR": 7, "10 YR": 10, "20 YR": 20, "30 YR": 30}


def tcurve(kind):
    y = datetime.date.today().year
    u = f"https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{y}/all?type={kind}&field_tdr_date_value={y}&page&_format=csv"
    t = get_url(u).text.strip().splitlines()
    hd = [h.strip('"') for h in t[0].split(",")]
    for ln in t[1:]:
        c = ln.split(",")
        pts = sorted((TEN[h], float(v)) for h, v in zip(hd[1:], c[1:]) if h in TEN and v.strip() not in ("", "N/A"))
        if len(pts) >= 4:
            m, d, yy = c[0].split("/")
            return f"{yy}-{m}-{d}", pts
    raise RuntimeError(kind + " 곡선 없음")


def interp(pts, t):
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    for (a, ya), (b, yb) in zip(pts, pts[1:]):
        if a <= t <= b: return ya + (yb - ya) * (t - a) / (b - a)


def frac(c):
    w = int(c); f = round((c - w) * 8)
    if abs(c - w - f / 8) > 1e-6: return f"{c:g}"
    return f"{w}" + ({0: "", 1: " 1/8", 2: " 1/4", 3: " 3/8", 4: " 1/2", 5: " 5/8", 6: " 3/4", 7: " 7/8"}[f])


def clean_px(c, y, mat, today):
    """반년 이표 c%, 수익률 y%(반년 복리) → 깔끔한 가격(액면 100). 만기에서 6개월씩 거꾸로 이표일."""
    md = datetime.date.fromisoformat(mat); ds = []; k = 0
    while True:
        mm = md.month - 6 * k; yy = md.year + (mm - 1) // 12; mm = (mm - 1) % 12 + 1
        try: d = md.replace(year=yy, month=mm)
        except ValueError: d = md.replace(year=yy, month=mm, day=28)
        if d <= today: prev = d; break
        ds.append(d); k += 1
    ds.reverse(); per = (ds[0] - prev).days or 182; f = (ds[0] - today).days / per
    dirty = sum((c / 2 + (100 if i == len(ds) - 1 else 0)) / (1 + y / 200) ** (i + f) for i in range(len(ds)))
    return dirty - c / 2 * (1 - f)


KO_ERR = {"krw": "원화채권", "ust": "미국채(미래에셋)", "aud": "호주채", "notice": "채권 공지", "funds": "공모펀드", "els": "ELS", "els_done": "지난 ELS",
          "td": "브라질 국채", "td_hist": "브라질 국채 기록", "anb": "브라질 채권 시세", "ust_all": "미국채 전체 목록", "bm": "기준 지수"}


def ust_all(mirae):
    today = datetime.date.today()
    rd = get_url(FD + "?sort=-record_date&page[size]=1").json()["data"][0]["record_date"]
    rows, p = [], 1
    while True:
        j = get_url(FD + f"?filter=record_date:eq:{rd}&page[size]=1000&page[number]={p}").json()
        rows += j["data"]
        if p >= j["meta"]["total-pages"]: break
        p += 1
    cd, nom = tcurve("daily_treasury_yield_curve")
    try: rd2, real = tcurve("daily_treasury_real_yield_curve")
    except Exception: real = None
    sold = {(round(x.get("cpn") or 0, 3), x.get("mat")) for x in ((mirae or {}).get("items") or [])}
    K = {"Notes": "N", "Bonds": "B", "Inflation-Protected Securities": "TIPS", "Bills Maturity Value": "Bill", "Floating Rate Notes": "FRN"}
    by = {}
    for r in rows:
        k = K.get(r["security_class1_desc"]); cu = r["security_class2_desc"]
        if not k or not cu or cu == "null" or r["maturity_date"] in (None, "null") or r["maturity_date"] <= today.isoformat(): continue
        o = by.get(cu)
        amt = None if r["outstanding_amt"] in (None, "null") else float(r["outstanding_amt"])
        if o is None:
            by[cu] = {"cu": cu, "k": k, "cpn": None if r["interest_rate_pct"] in (None, "null") else float(r["interest_rate_pct"]),
                      "mat": r["maturity_date"], "iss": r["issue_date"], "out": amt}
        else:
            if amt and not o["out"]: o["out"] = amt
            if r["issue_date"] < o["iss"]: o["iss"] = r["issue_date"]
    out = []
    for o in by.values():
        t = (datetime.date.fromisoformat(o["mat"]) - today).days / 365.25
        c = o["cpn"] or 0
        if o["k"] in ("N", "B"):
            y = interp(nom, t); px = clean_px(c, y, o["mat"], today)
        elif o["k"] == "Bill":
            y = interp(nom, t); px = 100 / (1 + y / 100 * t)
        elif o["k"] == "TIPS" and real:
            y = interp(real, max(t, real[0][0])); px = None     # 실질 수익률(물가 뺀 것) — 5년 미만은 5년 값으로
        else:
            y = px = None
        o["out"] = round(o["out"] / 1000, 1) if o["out"] else None     # 백만 달러 → 십억 달러
        o["y"] = round(y, 3) if y is not None else None
        o["px"] = round(px, 2) if px else None
        o["nm"] = ("T " + frac(c) + " " + o["mat"][5:7] + "/" + o["mat"][8:10] + "/" + o["mat"][2:4]) if o["k"] in ("N", "B", "TIPS") else ("T-Bill " + o["mat"][5:7] + "/" + o["mat"][8:10] + "/" + o["mat"][2:4]) if o["k"] == "Bill" else ("FRN " + o["mat"][5:7] + "/" + o["mat"][8:10] + "/" + o["mat"][2:4])
        if o["k"] == "TIPS": o["nm"] = "TII" + o["nm"][1:]
        if (round(c, 3), o["mat"]) in sold and o["k"] in ("N", "B"): o["mir"] = 1
        out.append(o)
    out.sort(key=lambda x: x["mat"])
    return {"mspd": rd, "curve": cd, "n": len(out), "items": out}


def main():
    old = {}
    try:
        old = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        pass
    P = {"updated": datetime.datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "src": B, "errors": []}
    try:
        S.get(B + "/", timeout=30)
    except Exception as e:
        ERR.append(f"첫 화면: {e}")

    def run(key, fn, *a):
        try:
            P[key] = fn(*a)
            print("✓", key, len(P[key]) if isinstance(P[key], list) else len(P[key].get("items", [])))
        except Exception as e:
            ERR.append(f"{KO_ERR.get(key, key)}: {str(e)[:200]}")   # 🔧 11/16 자가 업그레이드: 화면에 영어 내부 이름 대신 한글 (health #bond·#fund·#els)
            P[key] = old.get(key)
            print("✗", key, e)
    run("krw", krw_bonds)
    run("ust", board_sale, "1282")
    run("aud", board_sale, "2078")
    run("notice", bond_notices)
    run("funds", funds)
    run("els", els, "01")
    run("els_done", els, "02")
    run("td", tesouro)
    run("td_hist", tesouro_hist)
    # 10/16 사용자 「사모펀드 다 빼고 이 리스트에 있는것만」 → 화면 목록에선 뺌.
    # 10/16 2차 「수익률 매일매일 업데이트」 → 금투협 사모 기준가는 따로 pv_kofia.json 으로만 (사모 라인업 중 금투협 공시 펀드를 앱이 매일 이어 붙임)
    P.pop("pv", None)
    try:
        KP = private_funds()
        json.dump({"asof": KP.get("asof"), "dates": KP.get("dates"), "i": {x["c"]: [x.get("nav"), x.get("d1"), x.get("w1"), x.get("m1"), x.get("m3")] for x in KP.get("items", []) if x.get("c")}},
                  open(os.path.join(os.path.dirname(OUT), "pv_kofia.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print("✓ pv_kofia", len(KP.get("items", [])))
        print("✓ pv_nav", pv_nav_hist(*PV_NOW))
    except Exception as e:
        ERR.append(f"금투협 사모 기준가: {str(e)[:120]}")
    # 🧮 10/16 사용자 「어떻게 해서든 찾으라고 · 아니면 구성 종목으로 네가 계산해」 — 금투협에 기준가가 없는 사모펀드 추정용:
    #    같은 운용사 공모펀드(사모재간접 = 그 운용사 사모펀드를 담은 공모펀드 포함)의 기준가 기록 → archive/x/pv_pub.json
    try:
        MGS = set(json.load(open(os.path.join(os.path.dirname(OUT), "pv_hold.json"), encoding="utf-8")).get("mg", {}).keys())
        d_, rows_ = kofia_date(datetime.datetime.now(KST).date(), 1)
        print("✓ pv_pub", pv_nav_hist(d_, rows_, "pv_pub.json", 1, lambda c, x: x.get("co") in MGS))
    except Exception as e:
        ERR.append(f"금투협 사모 기준가: {str(e)[:120]}")
    if any(x.startswith("금투협 사모 기준가") for x in ERR):   # 🔒 12/4 직접 접속이 막히면 오라클 서버 사본으로 메움
        try:
            r_ = pv_from_server(); print("✓ pv 서버 사본", r_); ERR.append(f"금투협 → 서버 사본: {r_}")
        except Exception as e:
            ERR.append(f"금투협 서버 사본: {str(e)[:120]}")
    run("anb", anbima)
    run("ust_all", ust_all, P.get("ust"))
    if isinstance(P.get("krw"), list):
        try:
            P["krw"] = bond_terms(P["krw"])
        except Exception as e:
            ERR.append(f"채권상세: {e}")
    # 펀드 구성은 따로 파일 (크기가 커서 누를 때만 받음)
    HP = os.path.join(os.path.dirname(OUT), "fund_hold.json")
    try:
        oldh = json.load(open(HP, encoding="utf-8"))
    except Exception:
        oldh = {}
    try:
        H = fund_holdings(P.get("funds") or [], oldh)
        json.dump(H, open(HP, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        print("✓ fund_hold", H.get("n"))
    except Exception as e:
        ERR.append(f"펀드 구성: {e}")
    if isinstance(P.get("els_done"), list):
        P["els_done"] = P["els_done"][:60]
    # 헤알/원 = (원/달러) ÷ (헤알/달러) — 야후 BRLKRW=X 는 하루치만 줘서 두 환율로 계산
    run("bm", bm_index)
    P["ust_hist"] = {"y10": fx_hist("^TNX"), "usdkrw": fx_hist("KRW=X")}
    if not P["ust_hist"]["y10"] and old.get("ust_hist"):
        P["ust_hist"] = old["ust_hist"]
    ub, uk = dict(fx_hist("BRL=X")), dict(P["ust_hist"]["usdkrw"])
    P["brl"] = {"fx": [[d, round(uk[d] / ub[d], 2)] for d in sorted(set(ub) & set(uk)) if ub[d]], "usdbrl": [[d, ub[d]] for d in sorted(ub)]}
    if not P["brl"]["fx"] and old.get("brl"):
        P["brl"] = old["brl"]
    try:
        P["brl_long"] = brl_long(P, old)
        print("✓ brl_long", {k: len(v) for k, v in P["brl_long"].items() if isinstance(v, list)})
    except Exception as e:
        ERR.append(f"브라질 10년 차트: {str(e)[:160]}")
        P["brl_long"] = old.get("brl_long")
    P["errors"] = ERR
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(P, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("errors:", ERR)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        OUT = sys.argv[1]
    main()
