/* 👆 1/1 A1/1-2 「살아 있는 시황 PDF」 (사용자 1/1 「네 추천대로」)
   전: 시황·컵 리포트 PDF 는 pdf.js 가 캔버스에 그림으로만 그림 → 그 안 종목 이름 30여 개는 누를 수 없어, 궁금하면 PDF 를 닫고 🔍 검색에서 다시 쳐야 했음
       (usage_pub 12/19~1/1: 시황 안에서 PDF 펼치기 15 · 크게 보기 14 · 확대 15 ↔ PDF 아래 접힌 카드 펼침 1)
   후: ① PDF 쪽마다 보이지 않는 「누름 칸」을 얹음 — PDF 글자층(getTextContent)에서 종목·ETF 이름을 찾아, 검색 목록(OPIDX · 약 2만7천)과 「정확히」 맞는 이름에만
          옅은 점선 밑줄 + 누름 칸 (자리는 쪽 크기의 % 라 확대 1×·1.6×·2.3× 를 바꿔도 안 어긋남 · 캔버스를 비웠다 다시 그려도 그대로)
       ② 누르면 그 종목리포트가 아래에서 올라옴(화면 82%) — PDF 는 뒤에 그대로, 닫으면(✕ · 바깥 · 손잡이 끌기 · ← 뒤로) 읽던 쪽·읽던 줄 그대로
          창 속은 같은 앱을 ?embed=1 로 연 것(smooth.js 와 같은 방식) · 한 번 연 창은 3분 동안 살려 둬 다음 이름은 바로 바뀜
       ③ PDF 맨 위 한 줄 「👆 밑줄 그은 종목 이름 n곳 — 누르면 그 종목이 올라와요」
   안 맞춘 이름은 그냥 둠(틀린 종목으로 잇느니 안 잇기): 한글 2글자 이름은 큰 종목(tier 3↑)이고 앞뒤가 끊겨 있을 때만 · 3글자↑ 는 tier 2↑ ·
   미국 티커(대문자 2~5자)는 큰 종목·ETF 만 · 흔한 약어(ETF·NEW·CPI…)는 뺌 · 같은 별칭이 두 종목에 걸리면 뺌 · 지수 이름(코스피·S&P)은 종목리포트가 없어 안 검.
   글자층이 없는 PDF(그림 PDF)는 예전 그대로. PDF 글·숫자·그리기(index.html renderPdf2)는 손대지 않음.
   끄기: 그 폰만 localStorage.setItem("pdftap_off","1") · 완전히: index.html 📦list 에서 ux0101b.js 줄 빼고 python3 tools/bundle.py */
(function(){
  var D = document;
  if (/[?&]embed=1/.test(location.search)) return;
  try { if (localStorage.getItem("pdftap_off") === "1") return; } catch(x) {}
  if (typeof window.opLoadIdx !== "function") return;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  /* ---------- 이름 사전 ---------- */
  var STOP_T = {};   // 티커처럼 보이지만 리포트에서 흔한 약어
  ("NEW ETF ETN ELS ELB DLS CEO CFO CPI PPI PCE GDP ISM PMI FOMC FED ECB BOJ BOE PBOC IMF OPEC WTI USD KRW JPY CNY EUR HKD DXY VIX SOX AI IT PC TV EV ESG IPO EPS PER PBR ROE ROA YOY QOQ MOM " +
   "CTA TT AM PM HOL PDF CNBC WSJ FT BBG KI DC IRP ISA NAV KOSPI KOSDAQ TIGER KODEX ACE SOL RISE PLUS HANARO ALL ARE FOR THE AND ANY CAN HAS ONE OUT BIG LOW TOP KEY PAY SEE RUN GO ON OR SO BY AT AN A I " +
   "US UK EU KR JP CN HK QQQM MA RSI MACD ATH YTD MTD QTD BP BPS TR DR LNG LPG HBM DDR NAND DRAM GPU CPU SSD HDD API SaaS M7 G7 G20 IB PB WM RP CD CP MMF TDF REIT MSCI FTSE SP NDX SPX DJI RUT")
    .split(" ").forEach(function(w){ STOP_T[w] = 1; });
  var STOP_K = {};   // 회사 이름이기도 한 흔한 낱말
  "나스닥 코스피 코스닥 다우 닛케이 항셍 대상 미래 동서 남성 국보 우진 대한 신세계 대원 신원 진도 한창 우성 서원 경방 대호 동방 유성 세방 부국 만도 선진 태양 대성 성장 기회 지주 화학 전자 금융 증권 은행 건설 통신 에너지 반도체 자동차 바이오 인터넷 게임 보험 철강 조선 해운 항공 유통 식품 제약 미디어 소프트웨어 하드웨어 기술 산업 소재 부동산 홀딩스 그룹 테크놀로지 테크놀로지스 인터내셔널 코퍼레이션 에너지스 파이낸셜 시스템 시스템즈 솔루션 솔루션즈 글로벌 아메리카 리소시스 테라퓨틱스 파마슈티컬스 바이오사이언스 네트웍스 커뮤니케이션스 엔터테인먼트 인더스트리스 모터스 에어라인스 리츠 캐피탈 뱅크 뱅코프 트러스트 서비스 리서치 디지털 미국 한국 일본 중국 홍콩 유럽 인도 대만 독일 영국"
    .split(" ").forEach(function(w){ STOP_K[w] = 1; });
  var HAN = /[가-힣]/, WORD = /[가-힣A-Za-z0-9]/, PART = "은는이가을를의와과도에로만";
  var DICT = null, DICTP = null;
  function build(L){
    var by2 = {}, n = 0, alt = {};
    function put(name, r, how){
      if (!name || name.length < 2) return;
      var k = name.slice(0, 2), a = by2[k] || (by2[k] = []);
      for (var i = 0; i < a.length; i++) if (a[i].n === name){ if ((r.tier || 0) > a[i].t){ a[i].s = r.sym; a[i].t = r.tier || 0; a[i].d = r.name; } return; }
      a.push({n: name, s: r.sym, t: r.tier || 0, d: r.name, h: how}); n++;
    }
    L.forEach(function(r){
      var nm = String(r.name || "").trim(), t = r.tier || 0;
      if (HAN.test(nm) && !STOP_K[nm]){
        var len = nm.replace(/\s/g, "").length;
        if ((len >= 5 && t >= 1) || (len >= 3 && t >= 2) || (len === 2 && t >= 3)) put(nm, r, len === 2 ? "k2" : "k");
      }
      if (r.mkt === "US" && /^[A-Z]{2,5}$/.test(r.sym) && !STOP_T[r.sym] && (r.sym.length === 2 ? t >= 4 : (t >= 3 || r.etf))) put(r.sym, r, "t");   // 2글자 티커는 큰 종목만
      // 별칭(하이닉스·마이크론 …): 이름에 띄어쓰기가 없는 큰 종목만 · 나중에 두 종목에 걸린 별칭은 버림
      if (t >= 4 && nm.indexOf(" ") < 0) (r.altRaw || []).forEach(function(w){ if (w.length >= 3 && w !== nm && !STOP_K[w] && /^[가-힣]+$/.test(w)){ var o = alt[w]; if (!o) alt[w] = {r: r, c: 1}; else if (o.r.sym !== r.sym) o.c++; } });
    });
    Object.keys(alt).forEach(function(w){ if (alt[w].c === 1) put(w, alt[w].r, "k"); });
    Object.keys(by2).forEach(function(k){ by2[k].sort(function(a, b){ return b.n.length - a.n.length; }); });
    return {by2: by2, n: n};
  }
  function dict(){
    if (DICT) return Promise.resolve(DICT);
    if (!DICTP) DICTP = window.opLoadIdx().then(function(L){ DICT = build(L || []); return DICT; }).catch(function(){ DICTP = null; return null; });
    return DICTP;
  }
  /* 한 줄(글자 조각)에서 이름 찾기 → [{a: 시작, b: 끝, s: 종목코드, d: 이름}] */
  function findIn(str, dc){
    var out = [], i = 0, L = str.length;
    while (i < L){
      var c = str.charAt(i);
      if (!WORD.test(c) || (i > 0 && WORD.test(str.charAt(i - 1)))){ i++; continue; }
      var cand = dc.by2[str.substr(i, 2)], hit = null;
      if (cand) for (var k = 0; k < cand.length && !hit; k++){
        var o = cand[k], n = o.n;
        if (str.substr(i, n.length) !== n) continue;
        var nx = str.charAt(i + n.length), nx2 = str.charAt(i + n.length + 1);
        if (o.h === "t"){ if (!WORD.test(nx)) hit = o; }                                   // 티커: 뒤가 끊겨야
        else if (!nx || !WORD.test(nx)) hit = o;                                            // 이름 뒤가 끊김
        else if (o.h === "k" && n.length >= 3 && PART.indexOf(nx) >= 0 && (!nx2 || !WORD.test(nx2))) hit = o;   // 「삼성전자는」 — 3글자↑ 만 조사 하나 허용
      }
      if (hit){ out.push({a: i, b: i + hit.n.length, s: hit.s, d: hit.d}); i += hit.n.length; }
      else { while (i < L && WORD.test(str.charAt(i))) i++; }
    }
    return out;
  }
  function cw(c){ var k = c.charCodeAt(0); return k > 0x2E7F ? 1 : c === " " ? 0.28 : /[A-Z0-9%&]/.test(c) ? 0.62 : /[a-z]/.test(c) ? 0.5 : /[.,·:;'|!]/.test(c) ? 0.28 : 0.55; }

  /* ---------- 쪽마다 누름 칸 ---------- */
  var BUSY = false;
  function layer(slot, pdf, dc){
    slot.__tl = 1;
    return pdf.getPage(+slot.dataset.pg).then(function(page){
      var vp = page.getViewport({scale: 1});
      return page.getTextContent().then(function(tc){
        var h = "", cnt = 0, U = window.pdfjsLib && pdfjsLib.Util, runs = [], R = null;
        // 이 PDF 는 한글을 글자 하나씩 따로 놓음 → 같은 줄에서 이어진 조각을 한 줄(run)로 모으고, 글자마다 가로 자리를 기억
        (tc.items || []).forEach(function(it){
          var s = it.str; if (!s) return;
          var m = U ? U.transform(vp.transform, it.transform) : it.transform;
          if (Math.abs(m[1]) > 0.01 || Math.abs(m[2]) > 0.01){ R = null; return; }          // 돌려 쓴 글자는 건너뜀
          var fh = Math.abs(m[3]) || it.height || 10, x = m[4], y = m[5], w = it.width || 0;
          if (/^\s+$/.test(s) && w > fh * 1.2){ R = null; return; }                          // 넓은 빈칸(칸 나눔)은 줄을 끊음
          if (!R || Math.abs(y - R.y) > fh * 0.3 || Math.abs(fh - R.fh) > R.fh * 0.15 || x - R.x1 > fh * 0.6 || x - R.x1 < -fh * 0.4){ R = {y: y, fh: fh, x1: x, s: "", cx: []}; runs.push(R); }
          var tot = 0, i; for (i = 0; i < s.length; i++) tot += cw(s.charAt(i));
          var acc = 0; for (i = 0; i < s.length; i++){ var c0 = acc; acc += cw(s.charAt(i)); R.cx.push([x + (tot ? w * c0 / tot : 0), x + (tot ? w * acc / tot : w)]); }
          R.s += s; R.x1 = x + w;
        });
        runs.forEach(function(r){
          if (r.s.length < 2) return;
          findIn(r.s, dc).forEach(function(q){
            var l = r.cx[q.a][0], w = r.cx[q.b - 1][1] - l, top = r.y - r.fh * 0.92, hh = r.fh * 1.3;
            if (w < 2 || l < -2 || l > vp.width) return;
            h += '<i class="ptl" data-psym="' + e(q.s) + '" data-pnm="' + e(q.d) + '" style="left:' + (l / vp.width * 100).toFixed(2) + '%;top:' + (top / vp.height * 100).toFixed(2) +
                 '%;width:' + (w / vp.width * 100).toFixed(2) + '%;height:' + (hh / vp.height * 100).toFixed(2) + '%"></i>'; cnt++;
          });
        });
        if (!slot.isConnected) return 0;
        if (cnt){ var d = D.createElement("div"); d.className = "ptl-l"; d.innerHTML = h; slot.appendChild(d); }
        return cnt;
      });
    }).catch(function(){ return 0; });
  }
  function hint(box, n){
    if (!n || !box.parentNode) return;
    var old = box.parentNode.querySelector(".ptl-hint"); if (old) old.remove();
    var p = D.createElement("div"); p.className = "ptl-hint"; p.innerHTML = "👆 밑줄 그은 종목 이름 <b>" + n + "곳</b> — 누르면 그 종목이 올라와요";
    box.parentNode.insertBefore(p, box);
  }
  function scan(){
    if (BUSY || D.hidden) return;
    var slots = [].filter.call(D.querySelectorAll(".pdfpg"), function(s){ return !s.__tl && s.parentNode && s.parentNode.__pdfst && s.parentNode.__pdfst.pdf && !s.parentNode.__pdfst.dead; });
    if (!slots.length) return;
    if (typeof cur !== "undefined" && cur === "onepager") return;
    BUSY = true;
    dict().then(function(dc){
      if (!dc || !dc.n) return;
      var box = slots[0].parentNode, pdf = box.__pdfst.pdf, mine = slots.filter(function(s){ return s.parentNode === box; }), tot = 0, i = 0;
      css();
      return (function next(){
        if (i >= mine.length || !box.__pdfst || box.__pdfst.pdf !== pdf) return;
        return layer(mine[i++], pdf, dc).then(function(c){ tot += c || 0; return new Promise(function(ok){ setTimeout(ok, 30); }).then(next); });
      })().then(function(){ hint(box, box.querySelectorAll(".ptl").length); });
    }).catch(function(){}).then(function(){ BUSY = false; });
  }
  setInterval(scan, 700);

  /* ---------- 아래에서 올라오는 종목 창 ---------- */
  var SH = null, KILL = 0;
  function frameGo(sym){
    var f = SH && SH.f, t0 = Date.now(); if (!f) return;
    SH.want = sym; SH.el.classList.remove("ready");
    (function wait(){
      if (!SH || SH.f !== f || SH.want !== sym) return;
      var w = null; try { w = f.contentWindow; } catch(x) {}
      var ok = false; try { ok = w && typeof w.openOP === "function" && w.cur && w.M; } catch(x) {}
      if (ok){ try { w.openOP(sym); w.scrollTo(0, 0); } catch(x) {} setTimeout(function(){ if (SH && SH.want === sym) SH.el.classList.add("ready"); }, 350); return; }
      if (Date.now() - t0 > 20000){ SH.el.classList.add("ready"); return; }
      setTimeout(wait, 150);
    })();
  }
  function openSheet(sym, name){
    clearTimeout(KILL);
    if (!SH){
      var el = D.createElement("div"); el.id = "ptsh";
      el.innerHTML = '<div class="pt-bg"></div><div class="pt-sh"><div class="pt-top"><i class="pt-grip"></i><b class="pt-t"></b>' +
        '<button type="button" class="pt-full">전체 화면 ⤢</button><button type="button" class="pt-x" aria-label="닫기">✕</button></div>' +
        '<div class="pt-load"><i></i></div><iframe class="pt-f" title="종목리포트" src="index.html?embed=1&v=' + encodeURIComponent(window.APPV || "") + '#onepager"></iframe></div>';
      D.body.appendChild(el);
      SH = {el: el, f: el.querySelector(".pt-f"), open: false};
      el.querySelector(".pt-bg").onclick = closeSheet0; el.querySelector(".pt-x").onclick = closeSheet0;
      el.querySelector(".pt-full").onclick = function(){ var s = SH && SH.want; closeSheet0(); if (s && typeof window.openOP === "function") window.openOP(s); };
      drag(el.querySelector(".pt-top"), el.querySelector(".pt-sh"));
    }
    SH.el.querySelector(".pt-t").textContent = "📄 " + (name || sym);
    SH.open = true; SH.el.style.display = "";
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (SH) SH.el.classList.add("on"); }); });
    frameGo(sym);
    wrapBack();
  }
  function closeSheet0(){
    if (!SH || !SH.open) return;
    SH.open = false; SH.el.classList.remove("on");
    var el = SH.el; setTimeout(function(){ if (SH && SH.el === el && !SH.open) el.style.display = "none"; }, 300);
    clearTimeout(KILL); KILL = setTimeout(function(){ if (SH && !SH.open){ SH.el.remove(); SH = null; } }, 180000);   // 3분 뒤엔 창 속 앱을 내려 메모리 돌려줌
  }
  function drag(handle, sheet){
    var y0 = null, dy = 0;
    handle.addEventListener("touchstart", function(ev){ if (ev.target.closest("button")) return; y0 = ev.touches[0].clientY; dy = 0; sheet.style.transition = "none"; }, {passive: true});
    handle.addEventListener("touchmove", function(ev){ if (y0 == null) return; dy = Math.max(0, ev.touches[0].clientY - y0); sheet.style.transform = "translateY(" + dy + "px)"; }, {passive: true});
    handle.addEventListener("touchend", function(){ if (y0 == null) return; sheet.style.transition = ""; sheet.style.transform = ""; if (dy > 90) closeSheet0(); y0 = null; });
  }
  // 오른쪽 아래 「← 뒤로」 단추: 종목 창이 떠 있으면 그 창만 닫음(PDF 는 그대로)
  function wrapBack(){ var g = window.goBack; if (typeof g !== "function" || g.__pt) return; var w = function(){ if (SH && SH.open){ closeSheet0(); return; } return g.apply(this, arguments); }; w.__pt = 1; if (g.__pk) w.__pk = 1; window.goBack = w; }
  window.addEventListener("popstate", function(){ if (SH && SH.open) closeSheet0(); });
  D.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && SH && SH.open) closeSheet0(); });

  D.addEventListener("click", function(ev){
    var t = ev.target && ev.target.closest && ev.target.closest(".ptl");
    if (!t){   // 1× 에선 이름이 손톱보다 작음 → 쪽 어디든 눌린 자리에서 12px 안 가장 가까운 이름을 고름
      var slot = ev.target && ev.target.closest && ev.target.closest(".pdfpg"); if (!slot || SH && SH.open) return;
      var best = 13, x = ev.clientX, y = ev.clientY;
      [].forEach.call(slot.querySelectorAll(".ptl"), function(a){ var r = a.getBoundingClientRect();
        var dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0, dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0, d = Math.sqrt(dx * dx + dy * dy);
        if (d < best){ best = d; t = a; } });
      if (!t) return;
    }
    ev.preventDefault(); ev.stopPropagation();
    try { if (window.__usAdd) window.__usAdd("PDF · 👆 종목 이름 누름"); } catch(x) {}   // 종목 이름은 안 보냄
    openSheet(t.getAttribute("data-psym"), t.getAttribute("data-pnm"));
  }, true);

  var CSSD = false;
  function css(){
    if (CSSD) return; CSSD = true;
    var s = D.createElement("style");
    s.textContent =
      ".pdfpg .ptl-l{position:absolute;inset:0;z-index:2;pointer-events:none}" +
      ".pdfpg .ptl{position:absolute;display:block;pointer-events:auto;cursor:pointer;border-bottom:1.5px dotted rgba(37,99,235,.6);border-radius:3px;box-sizing:border-box;-webkit-tap-highlight-color:rgba(37,99,235,.18)}" +
      ".pdfpg .ptl:active{background:rgba(37,99,235,.16)}" +
      ".ptl-hint{font-size:12.5px;color:var(--sub);margin:2px 2px 8px;line-height:1.45}.ptl-hint b{color:var(--text);font-weight:700}" +
      "#sheet .ptl-hint{padding:0 8px}" +
      "#ptsh{position:fixed;inset:0;z-index:9001;pointer-events:none}" +
      "#ptsh .pt-bg{position:absolute;inset:0;background:rgba(0,0,0,.42);opacity:0;transition:opacity .25s;pointer-events:none}" +
      "#ptsh.on .pt-bg{opacity:1;pointer-events:auto}" +
      "#ptsh .pt-sh{position:absolute;left:0;right:0;bottom:0;height:82vh;height:82dvh;max-width:760px;margin:0 auto;background:var(--bg);border-radius:18px 18px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.4);" +
        "transform:translateY(103%);transition:transform .28s cubic-bezier(.2,.8,.2,1);display:flex;flex-direction:column;overflow:hidden;pointer-events:auto}" +
      "#ptsh.on .pt-sh{transform:translateY(0)}" +
      "#ptsh .pt-top{position:relative;display:flex;align-items:center;gap:8px;padding:16px 12px 10px;border-bottom:1px solid var(--line);touch-action:none;flex:none}" +
      "#ptsh .pt-grip{position:absolute;left:50%;top:6px;width:38px;height:5px;margin-left:-19px;border-radius:3px;background:var(--line)}" +
      "#ptsh .pt-t{flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}" +
      "#ptsh .pt-full{flex:none;border:1px solid var(--line);background:var(--panel);color:var(--sub);border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;font-weight:700}" +
      "#ptsh .pt-x{flex:none;width:36px;height:36px;border:0;border-radius:50%;background:var(--panel);color:var(--text);font-size:15px}" +
      "#ptsh .pt-f{flex:1;width:100%;border:0;background:var(--bg);opacity:0;transition:opacity .2s}" +
      "#ptsh.ready .pt-f{opacity:1}" +
      "#ptsh .pt-load{position:absolute;left:0;right:0;top:64px;height:3px;overflow:hidden}" +
      "#ptsh .pt-load i{display:block;width:40%;height:100%;background:#2f6bff;border-radius:2px;animation:ptld 1s ease-in-out infinite}" +
      "#ptsh.ready .pt-load{display:none}" +
      "@keyframes ptld{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}" +
      "@media (prefers-reduced-motion:reduce){#ptsh .pt-sh,#ptsh .pt-bg{transition:none}#ptsh .pt-load i{animation:none;width:100%;opacity:.5}}";
    D.head.appendChild(s);
  }
  window.__pdfTap = {find: function(s){ return DICT ? findIn(s, DICT) : null; }, dict: dict};   // 점검용
})();
