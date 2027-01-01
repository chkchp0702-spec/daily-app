/* 📦 app.b10.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 10/10 (ux1221.js … trim1228.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(10,102,["ux1221.js", "ux1221b.js", "ux1223.js", "ux1225.js", "ux1231.js", "ux0101.js", "ux0101b.js", "split.js", "mkt1224.js", "stab.js", "tm.js", "selfcheck.js", "harvest.js", "shelter.js", "pro1226.js", "pro1227.js", "wow1227.js", "trim1228.js"],[4, 117, 202, 280, 447, 604, 752, 990, 1105, 1537, 1585, 1804, 1862, 1906, 1930, 2067, 2182, 2743]);
/* ======== ux1221.js ======== */
/* 🚥 12/21 A12/21-1 「종목리포트 첫 줄 = 홈 깔때기의 결론 한 문장」 (사용자 12/21 「ㅇㅇ 네 뜻대로 진행」)
   종목리포트 맨 위 「지금은 관망·주목·진입 후보」 줄(plus3.js verdictCard .vd — 국면·52주·목표가 점수)을 **바꿔 끼움**(줄 추가 없음).
   홈 🔻 새 돈이면과 같은 순서·같은 말: ① 그 종목 시장의 규칙 주식 몫(say.js __ezE.grid 그대로) → ② 업종 20일 순위(pb1207.js __fnSecOf · 깔때기와 같은 자)
   → ③ 종목 신호(pick.js 👀 ☕ 컵·🪃 바닥 반등 후보 그대로). 시장 문이 닫혀 있으면 결론부터 「규칙상 지금 새로 안 삼」.
   13곳 규칙 밖 시장(유럽·대만 등)·ETF 는 「규칙 없음」/ 손대지 않음. 새 판정·새 계산 없음.
   줄을 누르면 🏠 오늘 🔻 새 돈이면으로(누른 횟수 = 「종목리포트 · 🚥 …」 로 집계 → 효과는 이 횟수로 잼).
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (pb1207.js 의 __fnSecOf 는 남아도 무해) */
(function(){
  var D = document, CUR = null;
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국", nikkei: "닛케이", hsi: "항셍", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판"};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function keyOf(c){
    c = String(c || "").toUpperCase();
    if (/\.KS$/.test(c)) return "kospi"; if (/\.KQ$/.test(c)) return "kosdaq"; if (/\.T$/.test(c)) return "nikkei"; if (/\.HK$/.test(c)) return "hsi";
    if (/\.SS$/.test(c)) return /^688/.test(c) ? "star50" : "shanghai"; if (/\.SZ$/.test(c)) return /^30[01]/.test(c) ? "chinext" : "shenzhen";
    return /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "sp500" : null;   // 점 꼬리가 다른 시장(.L·.DE·.TW 등)은 규칙 밖
  }
  function nk(c){ c = String(c || "").toUpperCase(); var m = /^(\d{6})(\.K[SQ])?$/.exec(c); return m ? m[1] : c; }
  function isEtf(sym){ try { return (window.OPIDX || []).some(function(x){ return x.sym === sym && x.etf; }); } catch(x) { return false; } }
  function grid(){
    try { if (window.__ezE && __ezE.grid && __ezE.grid.length) return Promise.resolve(__ezE.grid); } catch(x) {}
    return (window.__sayModel ? __sayModel() : Promise.resolve(null)).then(function(M){ return M && M.easy && M.easy.grid || null; }).catch(function(){ return null; });
  }
  function secOf(sym, k){
    if (!window.__fnSecOf || (k !== "kospi" && k !== "kosdaq" && k !== "sp500")) return Promise.resolve(null);
    return __fnSecOf(k === "sp500" ? sym : nk(sym), k === "sp500").catch(function(){ return null; });
  }
  function sigOf(sym){
    var p = window.__pickLoad ? Promise.resolve(__pickLoad()).catch(function(){ return null; }) : Promise.resolve(null);
    return p.then(function(){
      var c = nk(sym), C = window.__pickCups ? __pickCups() : null, B = window.__pickBottom ? __pickBottom() : null;
      var cu = C && C.list ? C.list.filter(function(x){ return nk(x.code) === c; })[0] : null;
      if (cu) return cu.fail ? {t: "❌ 컵 돌파 실패(" + (cu.failTxt || "기준가 아래") + ")", pos: false} : {t: "☕ 컵 " + (cu.ath ? "사상최고가 " : "") + "돌파 " + md(cu.brkday), pos: true};
      var bt = B && B.c ? B.c.filter(function(x){ return nk(x.code) === c; })[0] : null;
      if (bt) return {t: "🪃 바닥 반등 후보", pos: true};
      return {t: "종목 신호 없음", pos: false};
    });
  }

  function build(sym){
    var k = keyOf(sym);
    return Promise.all([grid(), secOf(sym, k), sigOf(sym)]).then(function(r){
      var G = r[0] || [], sec = r[1], sig = r[2] || {t: "", pos: false};
      var g = k ? G.filter(function(x){ return x.key === k; })[0] : null, sh = g ? g.share : null, nm = NM[k] || "";
      var ic, h, s = "";
      if (!g || sh == null){ ic = "⚪"; h = "규칙 없음 — 앱 규칙(13곳 지수) 밖 시장"; s = "시장 판정이 없어 아래 업종·종목 사실만 참고"; }
      else if (sh <= 0){
        ic = "🔴"; h = "규칙상 지금 새로 안 삼";
        s = nm + " 주식 0%" + (g.line && g.dist != null ? (g.dist <= 0.05 ? " · 다시 사는 선 " + n0(g.line) + "을 넘음 — 종가로 확인되면 " + (g.nxt != null ? g.nxt : 100) + "%" : " · 다시 사는 선 " + n0(g.line) + "까지 " + g.dist.toFixed(1) + "% 남음") : "");
      } else if (sh < 100){
        ic = "🟡"; h = nm + " 주식 " + sh + "% 담는 중";
        s = g.line && g.dist != null ? "다 담는 선 " + n0(g.line) + "까지 " + Math.max(0, g.dist).toFixed(1) + "%" : "규칙대로 일부만 담아요";
      } else {
        ic = "🟢"; h = nm + " 주식 100% 담는 중";
        s = g.ddn != null && g.line ? "줄이는 선 " + n0(g.line) + "까지 " + g.ddn.toFixed(1) + "%" : "규칙대로 다 담아요";
      }
      if (k === "sp500" && sec && sec.semi){ var sx = G.filter(function(x){ return x.key === "sox"; })[0]; if (sx && sx.share != null && sx.share !== sh) s += " · 미 반도체 지수는 주식 " + sx.share + "%"; }
      var t = [];
      if (sec && sec.name && sec.rank) t.push("업종 " + sec.name + " 20일 " + sec.rank + "/" + sec.n + "위" + (sec.hot ? " 🔥센 업종" : ""));
      if (sec && sec.theme) t.push("🔥테마 " + sec.theme);
      if (sig.t) t.push(sig.t + (sig.pos && sh === 0 ? " — 시장이 열리면 볼 것" : ""));
      return {ic: ic, h: h, s: s, t: t.join(" · ")};
    });
  }

  function paint(sym, el, M){
    if (CUR !== sym || !el.isConnected) return;
    var ic = el.querySelector(".vd-i"), body = ic && ic.nextElementSibling; if (!ic || !body) return;
    ic.textContent = M.ic;
    var b = D.createElement("button"); b.type = "button"; b.className = "fn21"; b.setAttribute("data-fn21", "1");
    b.innerHTML = '<b>🚥 ' + e(M.h) + '</b>' + (M.s ? '<small>' + e(M.s) + '</small>' : '') + (M.t ? '<small class="fn21-t">' + e(M.t) + ' <i aria-hidden="true">›</i></small>' : '') +
      '<small class="fn21-n">🔻 새 돈이면과 같은 순서(시장 → 업종 → 종목) · 매수 추천 아님</small>';
    body.replaceWith(b); el.setAttribute("data-fn21", sym);
  }
  function watch(sym){
    var t0 = Date.now(), M = null, busy = false;
    build(sym).then(function(m){ M = m; }).catch(function(){ M = false; });
    (function f(){
      if (CUR !== sym || M === false) return;
      var el = D.querySelector("#opsig .vd");
      if (el && M && el.getAttribute("data-fn21") !== sym){ paint(sym, el, M); return; }
      if (Date.now() - t0 < 20000) setTimeout(f, 250);
    })();
  }
  var OLD = window.sigBadges;
  if (typeof OLD === "function") window.sigBadges = function(sym){
    var p = OLD.apply(this, arguments);
    try { if (sym && !isEtf(sym)){ CUR = sym; watch(sym); } else CUR = null; } catch(x) {}
    return p;
  };
  D.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest("[data-fn21]"); if (!b || b.tagName !== "BUTTON") return;
    ev.stopPropagation();
    try { go("home"); } catch(x) { return; }
    var t0 = Date.now();
    (function f(){
      var o = D.querySelector('[data-pbopen="f"]');
      if (o){ if (!o.classList.contains("on")) o.click(); setTimeout(function(){ var x = D.querySelector('[data-pbopen="f"]'); if (x) x.scrollIntoView({behavior: "smooth", block: "start"}); }, 250); return; }
      if (Date.now() - t0 < 6000) setTimeout(f, 200);
    })();
  });
  var css = D.createElement("style");
  css.textContent = ".vd[data-fn21]{flex-wrap:wrap;align-items:flex-start}.vd[data-fn21]>.vd-i{font-size:22px;margin-top:2px}.vd[data-fn21]>.fn21{flex:1 1 calc(100% - 44px)}.vd[data-fn21]>:last-child:not(.fn21){margin-left:34px}" +
    ".fn21{display:block;flex:1 1 0;min-width:0;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}" +
    ".fn21 b{display:block;font-size:15px;line-height:1.35;word-break:keep-all}.fn21 small{display:block;color:var(--sub);font-size:12.5px;line-height:1.45;word-break:keep-all}" +
    ".fn21 .fn21-t{color:var(--text,inherit);opacity:.9;margin-top:2px}.fn21 .fn21-t i{font-style:normal;color:var(--acc,#7c9cff);font-weight:800}.fn21 .fn21-n{font-size:11px;opacity:.75;margin-top:2px}";
  D.head.appendChild(css);
})();
;
__bk(102);
/* ======== ux1221b.js ======== */
/* 🔒 12/21 A12/21-2 「잠금 화면 = 오늘의 주문서」 (사용자 12/21 「진행해」)
   ⚙️ 보기 설정 맨 아래 「🔒 잠금 화면」 → 아래에서 올라오는 창: 오늘 그림 미리보기(다 보이게 / 가린 판) · 주소 복사 · 아이폰 단축어 자동화 3단계 안내.
   그림은 서버(GitHub Actions lock.yml · lockshot.py)가 평일 KST 08:20 · 16:15 에 만듦 → archive/lock/{full.jpg, quiet.jpg, band.png, lock.json}
   앱은 그림을 만들지 않음 — 미리보기·안내만. 새 판정 없음 · 매수·매도 권유 아님.
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (그림 만들기는 .github/workflows/lock.yml schedule 지우기) */
(function(){
  var D = document, RAW = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/archive/lock/";
  var KIND = {full: {f: "full.jpg", t: "다 보이게"}, quiet: {f: "quiet.jpg", t: "가린 판 · 고객 앞"}, band: {f: "band.png", t: "띠만 · 내 사진 위에"}};
  var cur = "full", META = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) + (m[3] ? " " + m[3] : "") : ""; }
  function bust(){ return Math.floor(Date.now() / 300000); }
  function meta(){
    return fetch("archive/lock/lock.json?" + bust()).then(function(r){ if (!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
  }
  function steps(){
    var band = cur === "band";
    return '<ol class="lk-st">' +
      '<li><b>단축어</b> 앱 › 아래 <b>자동화</b> › ＋ › <b>특정 시간</b> → <b>08:30</b> · 반복 <b>매주 월~금</b> → <b>즉시 실행</b> 고르고 다음</li>' +
      (band
        ? '<li><b>새로운 빈 단축어</b> → 동작 <b>사진 찾기</b>(앨범 = 미리 만든 「잠금 배경」 · 개수 제한 1) → <b>URL</b>(위 주소 붙여넣기) → <b>URL의 콘텐츠 가져오기</b> → <b>이미지 오버레이</b>(아래 = 사진 · 위치 가운데 · 편집기 표시 끔)</li>' +
          '<li>동작 <b>배경화면 설정</b> → <b>잠금 화면</b>만 · <b>미리보기 표시</b> 끔. 사진은 세로 화면 크기(1179×2556 근처)일 때 띠 크기가 맞아요</li>'
        : '<li><b>새로운 빈 단축어</b> → 동작 <b>URL</b> 추가 → 위 주소 붙여넣기 → 동작 <b>URL의 콘텐츠 가져오기</b> 추가</li>' +
          '<li>동작 <b>배경화면 설정</b> 추가 → <b>잠금 화면</b>만 고르고 <b>미리보기 표시</b> 끄기 → 완료</li>') +
      '<li>같은 자동화를 <b>16:25</b> 로 하나 더(한국 장 마감 판정). 끄고 싶으면 자동화만 끄면 돼요</li></ol>';
  }
  function render(sh){
    var K = KIND[cur], url = RAW + K.f, b = sh.querySelector(".lk-root"); if (!b) return;
    var m = META, info = m ? ("그림 만든 때 " + md(m.at) + " · " + (m.asof ? md(m.asof) + " 종가 판정" : "판정 날짜 없음") + (m.stale ? " · ⚠️ 자료가 묵어서 「앱 열어 확인」 그림" : "")) : "그림 정보를 아직 못 받았어요(처음엔 평일 08:20·16:15 에 생겨요)";
    b.innerHTML =
      '<p class="lk-lead">폰을 켜면 앱을 안 열어도 <b>오늘의 주문서</b>가 잠금 화면 가운데에 보여요. 그림은 평일 <b>08:20 · 16:15</b> 에 새로 만들어지고, 아이폰 <b>단축어 자동화</b>가 받아서 배경화면으로 바꿔요.</p>' +
      '<div class="lk-seg" role="tablist">' + Object.keys(KIND).map(function(k){ return '<button type="button" data-lk="' + k + '" class="' + (k === cur ? "on" : "") + '">' + e(KIND[k].t) + '</button>'; }).join("") + '</div>' +
      '<div class="lk-pv' + (cur === "band" ? " band" : "") + '"><img alt="잠금 화면 그림 미리보기 — ' + e(K.t) + '" src="archive/lock/' + K.f + '?' + bust() + '" onerror="this.parentNode.classList.add(\'none\')"><span>아직 그림이 없어요</span></div>' +
      '<p class="lk-i">' + e(info) + '</p>' +
      (m && m[cur === "quiet" ? "quiet" : "full"] ? '<p class="lk-i">그림 글: ' + e(m[cur === "quiet" ? "quiet" : "full"].join(" / ")) + '</p>' : "") +
      '<div class="lk-u"><code>' + e(url) + '</code><button type="button" class="lk-cp">📋 주소 복사</button></div>' +
      steps() +
      '<p class="lk-n">· 그림 안 「만듦」 시각이 오래됐으면 앱에서 확인하세요(자료를 못 받은 날은 「⚠️ 어제 판정 · 앱 열어 확인」으로 바뀜)<br>· 고객 앞에서 폰을 자주 켜면 <b>가린 판</b>(바뀐 곳 수만)을 쓰세요<br>· 배경화면 설정 동작은 iOS 16 이상 · 참고용, 매수·매도 권유 아님</p>';
  }
  function open(){
    try { if (window.navPush) navPush({t: "go", key: window.cur, id: window.curDate}); } catch(x) {}
    if (window.closeSheet) closeSheet();
    var old = D.getElementById("uiset"); if (old) old.remove();
    var sh = D.createElement("div"); sh.id = "sheet";
    sh.innerHTML = '<div class="sh-top"><button aria-label="닫기" class="sh-x" onclick="goBack()">✕</button><b>🔒 잠금 화면에 오늘의 주문서</b></div><div class="sh-body"><div class="lk-root no-clp"></div></div>';
    D.body.appendChild(sh); D.body.classList.add("sheet-open"); try { updBack(); } catch(x) {}
    render(sh);
    meta().then(function(m){ META = m; if (sh.isConnected) render(sh); });
    sh.addEventListener("click", function(ev){
      var s = ev.target.closest("[data-lk]"); if (s){ cur = s.getAttribute("data-lk"); render(sh); return; }
      var c = ev.target.closest(".lk-cp"); if (!c) return;
      var u = RAW + KIND[cur].f, done = function(){ c.textContent = "✓ 복사됨"; setTimeout(function(){ c.textContent = "📋 주소 복사"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ window.prompt("주소를 길게 눌러 복사하세요", u); });
      else window.prompt("주소를 길게 눌러 복사하세요", u);
    });
  }
  window.__lockOpen = open;
  /* ⚙️ 보기 설정 창(up10.js #uiset)이 생길 때마다 아래 단추 줄에 하나 붙임 */
  function deco(){
    var g = D.querySelector("#uiset .us-go"); if (!g || g.querySelector(".lk-btn")) return;
    var b = D.createElement("button"); b.type = "button"; b.className = "lk-btn"; b.textContent = "🔒 잠금 화면";
    b.onclick = function(ev){ ev.stopPropagation(); open(); };
    g.insertBefore(b, g.firstChild);
  }
  new MutationObserver(function(ms){ for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length){ deco(); return; } }).observe(D.body || D.documentElement, {childList: true});
  var st = D.createElement("style");
  st.textContent =
    ".lk-root{padding:4px 2px 24px;font-size:14px;line-height:1.55;color:var(--text)}" +
    ".lk-lead{margin:0 0 12px}" +
    ".lk-seg{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.lk-seg button{flex:1 1 auto;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:999px;padding:7px 10px;font-size:13px;cursor:pointer}" +
    ".lk-seg button.on{background:var(--text);color:var(--bg,#0b0f17);font-weight:700}" +
    ".lk-pv{position:relative;width:62%;max-width:240px;margin:4px auto 8px;aspect-ratio:1179/2556;border-radius:22px;overflow:hidden;border:1px solid var(--line);background:#06080d}" +
    ".lk-pv.band{background:linear-gradient(160deg,#7a8fa6,#c9b59a 55%,#6d7f6a)}" +
    ".lk-pv img{width:100%;height:100%;object-fit:cover;display:block}.lk-pv span{display:none}" +
    ".lk-pv.none img{display:none}.lk-pv.none span{display:flex;position:absolute;inset:0;align-items:center;justify-content:center;color:#9aa3b6;font-size:13px}" +
    ".lk-i{margin:2px 0;font-size:12.5px;color:var(--sub,#9aa3b6);text-align:center}" +
    ".lk-u{display:flex;gap:6px;align-items:center;margin:12px 0 4px}.lk-u code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}" +
    ".lk-u button,.lk-btn{border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:10px;padding:8px 10px;font-size:13px;white-space:nowrap;cursor:pointer}" +
    ".lk-st{margin:12px 0 8px;padding-left:20px}.lk-st li{margin:0 0 8px}" +
    ".lk-n{margin:8px 0 0;font-size:12.5px;color:var(--sub,#9aa3b6)}";
  (D.head || D.documentElement).appendChild(st);
})();
;
__bk(103);
/* ======== ux1223.js ======== */
/* ⚡🔍 12/23 A12/23-1 「누르는 순간 찾아짐」 — 사용자 「네 추천대로 진행」
   전: 🔍 를 열 때마다 opdata/idx.json(2만7천 종목 · 3MB · 압축 0.8MB)을 새로 받아 2만7천 줄을 모두 다듬어야(norm) 결과가 나옴
       → 폰 흉내(CPU 4배 느림)에서 받기 빼고도 약 1.1초 + 휴대폰 망에서 0.8MB · 앱을 다시 켜면 처음부터.
   후: ① 한 번 다듬은 목록을 이 폰 저장소(IndexedDB · opidx1223)에 날짜와 함께 넣어 둠 → 다음부터는 받지도 다듬지도 않고 바로 꺼냄
       ② 첫 화면이 다 뜬 뒤 쉬는 틈(약 6초 뒤)에 미리 꺼내 둠 → 🔍 를 누르는 순간 이미 준비됨
       ③ 저장한 지 20시간이 넘으면: 일단 저장본으로 바로 쓰고, 뒤에서 새 목록을 받아 조금씩(멈춤 없이) 다듬은 뒤 바꿔 끼움(신규 상장·이름 바뀜 대비)
       ④ 저장소가 없거나 막히면(사생활 모드·사파리가 지움) 예전과 똑같이 받아서 씀
   검색 점수·결과는 예전과 같음(같은 다듬기 · 같은 opSearch).
   끄기: 콘솔 localStorage.setItem("opidx_off","1") (그 폰만) · 완전히: index.html 📦list 에서 ux1223.js 줄 빼고 python3 tools/bundle.py */
(function(){
  if (typeof window.opLoadIdx !== "function" || typeof norm !== "function") return;
  try { if (localStorage.getItem("opidx_off") === "1") return; } catch(z) {}
  var DBN = "opidx1223", STN = "k", KEY = "idx", FMT = 1, TTL = 20 * 3600e3;
  var orig = window.opLoadIdx, P = null, refreshing = false;
  function idb(){
    return new Promise(function(ok, no){
      try {
        var q = indexedDB.open(DBN, 1);
        q.onupgradeneeded = function(){ try { q.result.createObjectStore(STN); } catch(z) {} };
        q.onsuccess = function(){ ok(q.result); };
        q.onerror = q.onblocked = function(){ no(q.error || new Error("idb")); };
      } catch(e) { no(e); }
    });
  }
  function get(){ return idb().then(function(db){ return new Promise(function(ok, no){
    try { var t = db.transaction(STN, "readonly"), r = t.objectStore(STN).get(KEY);
      r.onsuccess = function(){ ok(r.result || null); db.close(); }; r.onerror = function(){ no(r.error); db.close(); }; } catch(e) { no(e); } }); }); }
  function put(v){ return idb().then(function(db){ return new Promise(function(ok){
    try { var t = db.transaction(STN, "readwrite"); t.objectStore(STN).put(v, KEY);
      t.oncomplete = function(){ ok(true); db.close(); }; t.onerror = t.onabort = function(){ ok(false); db.close(); }; } catch(e) { ok(false); } }); }).catch(function(){ return false; }); }
  // 예전 opLoadIdx 와 같은 다듬기 (index.html 「function opLoadIdx」 와 똑같이 맞출 것)
  function proc(r){ return {sym:r[0], name:r[1], mkt:r[2], built:r[4], etf:r[5] === "E", tier:r[6] || 0, key:norm(r[0] + " " + r[1] + " " + r[3]), n1:norm(r[1]), s1:norm(r[0]), alts:r[3].split(" ").map(norm),
    altRaw: r[3].split(" ").filter(function(w){ return /[가-힣]{2,}/.test(w); })}; }
  var SEP = "\u0001";
  function pack(L){ return JSON.stringify(L.map(function(r){ return [r.sym, r.name, r.mkt, r.built, r.etf ? 1 : 0, r.tier, r.key, r.n1, r.s1, r.alts.join(SEP), r.altRaw.join(SEP)]; })); }
  function unpack(s){ return JSON.parse(s).map(function(a){ return {sym:a[0], name:a[1], mkt:a[2], built:a[3], etf:!!a[4], tier:a[5], key:a[6], n1:a[7], s1:a[8],
    alts: a[9] ? a[9].split(SEP) : [""], altRaw: a[10] ? a[10].split(SEP) : []}; }); }
  function save(L){ var s; try { s = pack(L); } catch(e) { return; } put({f: FMT, t: Date.now(), n: L.length, s: s}); }
  function swap(L){ OPIDX = L; try { PHON = null; OP_CHO = null; } catch(z) {} window.__opidxAt = Date.now(); }
  // 멈춤 없이 조금씩 다듬기 (뒤에서 새로 받을 때만)
  function procSlow(x){ return new Promise(function(ok){ var out = new Array(x.length), i = 0;
    (function step(){ var end = Math.min(x.length, i + 1500); for (; i < end; i++) out[i] = proc(x[i]); if (i < x.length) setTimeout(step, 16); else ok(out); })(); }); }
  function refresh(){
    if (refreshing) return; refreshing = true;
    getJSON(OPD + "idx.json", {ttl: 0}).then(function(x){ if (!Array.isArray(x) || x.length < 1000) throw 0; return procSlow(x); })
      .then(function(L){ swap(L); window.__opidxSrc = "새로 받음(뒤에서)"; save(L); })
      .catch(function(){}).then(function(){ refreshing = false; });
  }
  window.opLoadIdx = function(){
    if (OPIDX) return Promise.resolve(OPIDX);
    if (P) return P;
    var t0 = performance.now();
    P = get().catch(function(){ return null; }).then(function(rec){
      if (!OPIDX && rec && rec.f === FMT && rec.s && rec.n > 1000){
        try { swap(unpack(rec.s)); window.__opidxSrc = "폰 저장본 " + new Date(rec.t).toLocaleString("ko-KR"); } catch(e) { OPIDX = null; }
        if (OPIDX){ window.__opidxMs = Math.round(performance.now() - t0);
          if (Date.now() - rec.t > TTL) setTimeout(refresh, 8000);
          return OPIDX; }
      }
      if (OPIDX) return OPIDX;
      return orig().then(function(L){ window.__opidxSrc = "새로 받음"; window.__opidxMs = Math.round(performance.now() - t0); window.__opidxAt = Date.now();
        setTimeout(function(){ save(L); }, 1500); return L; });
    });
    P.then(null, function(){ P = null; });   // 실패하면 다음에 다시
    return P;
  };
  // 첫 화면이 다 뜬 뒤 쉬는 틈에 미리 — 🔍 누르는 순간 준비돼 있게
  function warm(){
    try { var c = navigator.connection; if (c && c.saveData) return; } catch(z) {}
    var go = function(){ if (!OPIDX) window.opLoadIdx().catch(function(){}); };
    if (window.requestIdleCallback) requestIdleCallback(go, {timeout: 4000}); else go();
  }
  if (document.readyState === "complete") setTimeout(warm, 6000);
  else window.addEventListener("load", function(){ setTimeout(warm, 6000); });
})();
;
__bk(104);
/* ======== ux1225.js ======== */
/* 📈 12/25 A12/25-1 「종목을 열자마자 손가락으로 훑는 1년 차트 — 배경에 '그 시장 지수가 50일선 위/아래였던 때' 띠」 (사용자 12/25 「네 추천대로 진행」)
   종목리포트 맨 위 🚥 규칙 줄(ux1221) 바로 아래에 어두운 1년 차트 한 장:
     · 머리: 지금 가격(크게) · 1년 등락 · 종가 날짜(장중이면 실시간)
     · 선: 이 종목 1년 주간 종가(opdata p 조각 — 아래 흰 PDF 미리보기 그래프와 같은 자료)
     · 배경 띠: 그 종목 시장 지수(코스피·코스닥·S&P500·닛케이·항셍·상해…)가 그 주에 50일선 위면 옅은 초록, 아래면 회색
       (archive/x/ix_band.json — pb_today.py 가 6시간마다 13곳 지수 종가·50일선을 날짜와 함께 씀)
     · 손가락으로 훑으면: 그 주 날짜 · 종목 값 · 지수 값 · 「50일선 위/아래」
     · 한 줄: 띠로 나눠 본 1년 — 초록 주 n개 동안 ±% · 회색 주 m개 동안 ±% (지난 흐름일 뿐)
   ⚠️ 띠는 「지수 50일선 위·아래」 하나만 본 것 — 앱 규칙(🚥 줄)과 같지 않음. 오늘 띠와 규칙이 엇갈리면 그렇다고 적고 「판단은 🚥 규칙 줄」.
   보고 때와 다른 점: 흰 PDF 미리보기 안 그래프는 남김(PDF 로 나가는 문서라 빼면 PDF 에서도 빠짐) · 띠 이름을 「규칙」이 아니라 「지수 50일선 위·아래」로(날짜별 실제 규칙은 폰 자료로 다시 못 셈).
   새 판정·매수 권유 없음. 끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (pb_today.py 의 ix_band 는 남아도 무해) */
(function(){
  var D = document, CUR = null, BAND = null, HINT = '<span class="yc-hint">👆 차트를 손가락으로 훑으면 그 주 값이 여기 나와요</span>';
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nikkei: "닛케이", hsi: "항셍", shanghai: "상해종합", shenzhen: "심천성분", star50: "과창판50", chinext: "창업판"};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v, d){ var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a; }
  function keyOf(c){
    c = String(c || "").toUpperCase();
    if (/\.KS$/.test(c)) return "kospi"; if (/\.KQ$/.test(c)) return "kosdaq"; if (/\.T$/.test(c)) return "nikkei"; if (/\.HK$/.test(c)) return "hsi";
    if (/\.SS$/.test(c)) return /^688/.test(c) ? "star50" : "shanghai"; if (/\.SZ$/.test(c)) return /^30[01]/.test(c) ? "chinext" : "shenzhen";
    return /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "sp500" : null;
  }
  function unitOf(c){ c = String(c || "").toUpperCase(); return /\.K[SQ]$/.test(c) ? "원" : /\.T$/.test(c) ? "엔" : /\.HK$/.test(c) ? "홍콩달러" : /\.S[SZ]$/.test(c) ? "위안" : /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "달러" : ""; }
  function fp(v, u){ if (window.fmtPrice) return fmtPrice(v, u); return (+v).toLocaleString("en-US", {maximumFractionDigits: 2}) + (u ? " " + u : ""); }
  function ix(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 100) / 100).toLocaleString("en-US"); }
  function dd(s){ return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); }
  function iso(t){ return new Date(t).toISOString().slice(0, 10); }
  function md(t){ var d = new Date(t); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate(); }
  function gj(u, ttl){ return (window.getJSON ? getJSON(u, {ttl: ttl}) : fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; }); }
  function band(){ return BAND || (BAND = gj("archive/x/ix_band.json?" + Math.floor(Date.now() / 1800000), 1800000).then(function(j){ if (!j) BAND = null; return j; })); }
  function pOf(sym){
    var sh = window.opShard ? opShard(sym) : null; if (!sh || !window.OPD) return Promise.resolve(null);
    var P = window.OPP && OPP[sh] ? Promise.resolve(OPP[sh]) : gj(OPD + "p/" + sh + ".json", 3600000).then(function(j){ if (j && window.OPP) OPP[sh] = j; return j; });
    return P.then(function(j){ var p = j && j[sym]; if (p && window.LIVEPX) try { p = LIVEPX.apply(sym, p); } catch(x) {} return p || null; });
  }
  function grid(){
    try { if (window.__ezE && __ezE.grid && __ezE.grid.length) return Promise.resolve(__ezE.grid); } catch(x) {}
    return (window.__sayModel ? __sayModel() : Promise.resolve(null)).then(function(M){ return M && M.easy && M.easy.grid || null; }).catch(function(){ return null; });
  }

  /* 지수 띠: 주 날짜 → 그날까지 마지막 종가의 50일선 위(1)/아래(0)/모름(null) */
  function mkIdx(B){
    if (!B || !B.t || !B.t.length) return null;
    var s = dd(B.s), T = B.t.map(function(x){ return s + x * 864e5; });
    return function(t){
      var lo = 0, hi = T.length - 1, j = -1;
      if (t < T[0]) return null;
      while (lo <= hi){ var m = (lo + hi) >> 1; if (T[m] <= t){ j = m; lo = m + 1; } else hi = m - 1; }
      if (j < 0 || t - T[j] > 10 * 864e5) return null;
      var c = B.c[j], a = B.m[j];
      return {c: c, m: a, up: a == null ? null : (c >= a ? 1 : 0), d: T[j]};
    };
  }

  function build(sym, p, B, G){
    var vals = (p[6] || []).slice(), n = vals.length; if (n < 8) return null;
    if (p[1] != null) vals[n - 1] = p[1];                         // 장중이면 마지막 점 = 지금 값
    var u = unitOf(sym), k = keyOf(sym), IB = B && B.mk && k ? B.mk[k] : null, at = mkIdx(IB), nm = NM[k] || "지수";
    var tEnd = dd(p[0]), W = [];
    for (var i = 0; i < n; i++){ var t = tEnd - (n - 1 - i) * 7 * 864e5; W.push({t: t, v: vals[i], x: at ? at(t) : null}); }
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rg = (hi - lo) || 1;
    var SW = 340, SH = 132, pl = 4, pr = 4, pt = 8, pb = 16, st = (SW - pl - pr) / (n - 1);
    var X = function(i){ return pl + i * st; }, Y = function(v){ return pt + (hi - v) / rg * (SH - pt - pb); };
    var up = vals[n - 1] >= vals[0], col = up ? "var(--up,#e66767)" : "var(--down,#3987e5)";
    var s = '<svg viewBox="0 0 ' + SW + ' ' + SH + '" class="yc-svg" role="img" aria-label="1년 주가 · 배경은 ' + e(nm) + ' 50일선 위 아래">';
    // 배경 띠(같은 상태가 이어지면 한 덩어리)
    var run = null;
    function flush(endI){ if (!run || run.up == null) return; var a = Math.max(pl, X(run.i) - st / 2), b = Math.min(SW - pr, X(endI) + st / 2);
      s += '<rect x="' + a.toFixed(1) + '" y="' + pt + '" width="' + Math.max(0.5, b - a).toFixed(1) + '" height="' + (SH - pt - pb) + '" class="' + (run.up ? "yc-g" : "yc-r") + '"/>'; }
    for (i = 0; i < n; i++){ var uu = W[i].x ? W[i].x.up : null; if (!run || run.up !== uu){ if (run) flush(i - 1); run = {i: i, up: uu}; } }
    flush(n - 1);
    var line = W.map(function(w, i){ return X(i).toFixed(1) + "," + Y(w.v).toFixed(1); }).join(" ");
    s += '<polygon points="' + X(0).toFixed(1) + ',' + (SH - pb) + ' ' + line + ' ' + X(n - 1).toFixed(1) + ',' + (SH - pb) + '" fill="' + col + '" opacity="0.10"/>';
    s += '<polyline points="' + line + '" fill="none" stroke="' + col + '" stroke-width="1.9" stroke-linejoin="round"/>';
    s += '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(vals[n - 1]).toFixed(1) + '" r="3.2" fill="' + col + '"/>';
    s += '<text x="' + pl + '" y="' + (SH - 3) + '" class="yc-ax">' + iso(W[0].t).slice(2).replace(/-/g, ".") + '</text><text x="' + (SW - pr) + '" y="' + (SH - 3) + '" class="yc-ax" text-anchor="end">' + iso(tEnd).slice(2).replace(/-/g, ".") + '</text>';
    s += '<line class="yc-cur" x1="0" x2="0" y1="' + pt + '" y2="' + (SH - pb) + '" style="display:none"/><circle class="yc-dot" r="4" cx="0" cy="0" fill="' + col + '" style="display:none"/></svg>';
    // 띠로 나눠 본 1년(그 주 시작 때 띠 색으로 그 주 등락을 나눔)
    var gA = 1, rA = 1, gN = 0, rN = 0;
    for (i = 1; i < n; i++){ var b0 = W[i - 1].x; if (!b0 || b0.up == null || !(W[i - 1].v > 0)) continue; var r = W[i].v / W[i - 1].v; if (b0.up){ gA *= r; gN++; } else { rA *= r; rN++; } }
    var now = W[n - 1].x, g = G && k ? G.filter(function(z){ return z.key === k; })[0] : null, sh = g ? g.share : null;
    var chg = (vals[n - 1] / vals[0] - 1) * 100;
    var h = '<div class="yc" data-yc="' + e(sym) + '">';
    h += '<div class="yc-hd"><b class="yc-px">' + e(fp(vals[n - 1], u)) + '</b><span class="' + (up ? "yc-up" : "yc-dn") + '">1년 ' + sg(chg) + '%</span><small>' + (p.lv ? e(p.lv) + " 실시간" : md(tEnd) + " 종가") + '</small></div>';
    h += '<div class="yc-tip" aria-live="polite">' + HINT + '</div><div class="yc-box">' + s + '</div>';
    if (IB && at){
      h += '<div class="yc-lg"><span><i class="yc-g"></i>' + e(nm) + ' 50일선 위</span><span><i class="yc-r"></i>아래</span></div>';
      if (gN + rN >= 8) h += '<p class="yc-t">띠로 나눠 본 1년 — <b class="yc-g2">초록 주 ' + gN + '개 동안 ' + sg((gA - 1) * 100) + '%</b> · <b class="yc-r2">회색 주 ' + rN + '개 동안 ' + sg((rA - 1) * 100) + '%</b>' +
        (now && now.up != null ? ' · 지금은 ' + (now.up ? "초록(" + nm + " 50일선 위)" : "회색(" + nm + " 50일선 아래)") : '') + '</p>';
      var clash = now && now.up != null && sh != null && ((now.up === 1 && sh <= 0) || (now.up === 0 && sh >= 100));
      h += '<p class="yc-n">' + (clash ? '⚠️ 오늘은 띠(' + nm + ' 50일선 ' + (now.up ? "위" : "아래") + ')와 앱 규칙(주식 ' + sh + '%)이 달라요 — 판단은 위 🚥 규칙 줄 · ' : '') +
        '띠 = 지수가 50일선 위·아래였던 때만 본 것(앱 규칙과 같지 않을 수 있음) · 주간 종가 · 지난 흐름일 뿐 앞일 보장 아님</p>';
    } else {
      h += '<p class="yc-n">주간 종가 · ' + (k ? "지수 띠 자료를 아직 못 받았어요" : "이 시장은 지수 띠가 없어요(앱 13곳 밖)") + '</p>';
    }
    h += '</div>';
    return {html: h, W: W, X: X, Y: Y, st: st, n: n, u: u, nm: nm, SW: SW};
  }

  function wire(box, M){
    var svg = box.querySelector(".yc-svg"), tip = box.querySelector(".yc-tip"), cur = svg.querySelector(".yc-cur"), dot = svg.querySelector(".yc-dot"), T = null;
    function show(cx){
      var r = svg.getBoundingClientRect(); if (!r.width) return;
      var x = (cx - r.left) / r.width * M.SW, i = Math.max(0, Math.min(M.n - 1, Math.round((x - M.X(0)) / M.st))), w = M.W[i];
      cur.setAttribute("x1", M.X(i)); cur.setAttribute("x2", M.X(i)); cur.style.display = "";
      dot.setAttribute("cx", M.X(i)); dot.setAttribute("cy", M.Y(w.v)); dot.style.display = "";
      var b = w.x, last = i === M.n - 1;
      tip.innerHTML = '<b>' + (last ? "지금" : md(w.t) + " 주") + '</b> ' + e(fp(w.v, M.u)) + (b ? ' · ' + e(M.nm) + ' ' + ix(b.c) + (b.up == null ? '' : ' <em class="' + (b.up ? "yc-g2" : "yc-r2") + '">50일선 ' + (b.up ? "위" : "아래") + '</em>') : '');
      tip.classList.add("on");
      clearTimeout(T);
    }
    function hide(){ clearTimeout(T); T = setTimeout(function(){ cur.style.display = "none"; dot.style.display = "none"; tip.classList.remove("on"); tip.innerHTML = HINT; }, 2500); }
    var act = false;
    svg.addEventListener("pointerdown", function(ev){ act = true; show(ev.clientX); });
    svg.addEventListener("pointermove", function(ev){ if (act || ev.pointerType === "mouse") show(ev.clientX); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function(t){ svg.addEventListener(t, function(){ act = false; hide(); }); });
  }

  /* 📐 등락 세 조각(app.b06 decompMount)이 나중에 🚥 바로 뒤로 끼어들어도 차트를 🚥 바로 아래 자리로 되돌림(15초 동안만) */
  function keep(host, box){
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function(){ var v = host.querySelector(".vd"); if (!box.isConnected){ mo.disconnect(); return; } if (v && v.parentNode === host && v.nextSibling !== box) host.insertBefore(box, v.nextSibling); });
    mo.observe(host, {childList: true}); setTimeout(function(){ mo.disconnect(); }, 15000);
  }
  function mount(sym){
    if (CUR !== sym) return;
    var t0 = Date.now(), data = Promise.all([pOf(sym), band(), grid()]);
    (function f(){
      if (CUR !== sym) return;
      var vd = D.querySelector("#opsig .vd");
      var host = vd ? vd.parentNode : null;
      if (!vd && Date.now() - t0 > 5000){ var o = D.getElementById("opsig"); if (o && o.isConnected && o.innerHTML) { host = o; } }
      if (!host){ if (Date.now() - t0 < 20000) setTimeout(f, 250); return; }
      if (host.querySelector('.yc[data-yc="' + sym.replace(/"/g, "") + '"]')) return;
      data.then(function(r){
        if (CUR !== sym || !host.isConnected || host.querySelector(".yc")) return;
        var p = r[0]; if (!p) return;
        var M = build(sym, p, r[1], r[2]); if (!M) return;
        var w = D.createElement("div"); w.innerHTML = M.html; var box = w.firstChild;
        var v2 = host.querySelector(".vd");
        if (v2 && v2.parentNode === host) host.insertBefore(box, v2.nextSibling); else host.insertBefore(box, host.firstChild);
        wire(box, M);
        keep(host, box);
      });
    })();
  }
  var OLD = window.sigBadges;
  if (typeof OLD === "function") window.sigBadges = function(sym){
    var p = OLD.apply(this, arguments);
    try { if (sym){ CUR = sym; mount(sym); } else CUR = null; } catch(x) {}
    return p;
  };
  var css = D.createElement("style");
  css.textContent = ".yc{margin:10px 0 2px;padding:10px 12px 9px;border-radius:12px;background:var(--panel2)}" +
    ".yc-hd{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 9px}.yc-px{font-size:22px;font-weight:800;letter-spacing:-.3px}.yc-hd span{font-size:14px;font-weight:700}.yc-up{color:var(--up,#e66767)}.yc-dn{color:var(--down,#3987e5)}.yc-hd small{font-size:12px;color:var(--sub)}" +
    ".yc-box{position:relative;margin:6px 0 2px}.yc-svg{display:block;width:100%;height:auto;touch-action:pan-y;cursor:crosshair;-webkit-user-select:none;user-select:none}" +
    ".yc-svg .yc-g,.yc-lg i.yc-g{fill:rgba(52,199,89,.17);background:rgba(52,199,89,.30)}.yc-svg .yc-r,.yc-lg i.yc-r{fill:rgba(142,142,160,.13);background:rgba(142,142,160,.30)}" +
    ".yc-ax{font-size:9.5px;fill:var(--sub)}.yc-cur{stroke:var(--text,#fff);stroke-width:1;stroke-dasharray:2 2;opacity:.7}" +
    ".yc-tip{margin:5px 0 0;min-height:19px;font-size:12.5px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yc-tip .yc-hint{color:var(--sub);font-size:12px}.yc-tip.on{color:var(--text)}.yc-tip em{font-style:normal;font-weight:700}" +
    ".yc-lg{display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12px;color:var(--sub)}.yc-lg span{white-space:nowrap}.yc-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}" +
    ".yc-t{font-size:12.5px;margin:6px 0 0;word-break:keep-all;line-height:1.5}.yc-g2{color:#34c759}.yc-r2{color:var(--sub)}.yc-n{font-size:11.5px;color:var(--sub);margin:4px 0 0;word-break:keep-all;line-height:1.45}" +
    "html[data-ui=light] .yc-g2{color:#1e8e3e}html[data-ui=light] .yc-svg .yc-g{fill:rgba(30,142,62,.14)}";
  D.head.appendChild(css);
})();
;
__bk(105);
/* ======== ux1231.js ======== */
/* ⏳ 12/31 A12/31-1 「잠정 판정 / 확정 판정 두 겹 — 이 신호, 종가까지 버틸까?」 (사용자 12/31 「ㅇㅇ 네 추천대로」)
   🧾 오늘의 주문서 「다음 주문 후보」 줄 바로 아래에 한 칸:
   ① 장중에 값이 규칙선을 넘은 시장(__ezE.grid 의 dist·ddn ≤ 0.05 — 화면의 「선 넘음 · 종가 확인 중」과 같은 조건) → 「⏳ 잠정 · 종가까지 n시간 m분」
      + 그 시장·그 선(20·50·200일선)의 과거 기록 「장중에 선에 닿은 날 N번 중 종가도 넘은 건 M번 · 올해 n번 중 m번」(archive/x/flip_hist.json · flip_hist.py)
   ② 아직 안 넘었지만 선까지 1% 안인 시장 → 조용한 한 줄로 같은 기록
   ③ 이 폰이 장중에 본 잠정은 기억해 두었다가(localStorage jam1231) 종가 판정 뒤 「✅ 확정」/「↩ 뒤집힘」 한 줄 + 「이 폰이 본 잠정 n번 중 뒤집힘 m번」
   새 판정 없음 — 몫·선·거리는 say.js __ezE.grid 그대로, 과거 기록은 지수 일봉 사실만. 사라·팔라는 말 없음.
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (flip.yml 은 남아도 무해 · 완전히 끄려면 schedule 줄 지우기) */
(function(){
  var D = document, FH = null, FT = 0, LSK = "jam1231";
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국", nasdaq: "미국", nikkei: "닛케이", sox: "미 반도체", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크"};
  /* 정규장(한국 시각 · 분) — 종가까지 남은 시간용. 미국은 뉴욕 시각 09:30~16:00 */
  var HRS = {kospi: [540, 930], kosdaq: [540, 930], nikkei: [540, 930], shanghai: [630, 960], shenzhen: [630, 960], star50: [630, 960], chinext: [630, 960], hsi: [630, 1020], hscei: [630, 1020], hstech: [630, 1020]};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function load(){
    if (FH || Date.now() - FT < 60000) return; FT = Date.now();
    var u = "archive/x/flip_hist.json?" + Math.floor(Date.now() / 21600000);
    (window.getJSON ? getJSON(u, {ttl: 3600000}) : fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); }))
      .then(function(j){ if (j && j.mk){ FH = j; paint(); } }).catch(function(){});
  }
  /* 지금 그 시장이 열려 있나 · 종가까지 몇 분 (주말은 닫힘 · 휴장일은 grid 의 day 꼬리표로 거름) */
  function clock(k){
    try {
      var now = new Date(), us = k === "sp500" || k === "nasdaq" || k === "sox";
      var p = new Intl.DateTimeFormat("en-US", {timeZone: us ? "America/New_York" : "Asia/Seoul", hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit"}).formatToParts(now), o = {};
      p.forEach(function(x){ o[x.type] = x.value; });
      var m = (+o.hour % 24) * 60 + (+o.minute), h = us ? [570, 960] : HRS[k];
      if (!h || /Sat|Sun/.test(o.weekday)) return {open: false, left: null};
      return {open: m >= h[0] && m < h[1], left: h[1] - m};
    } catch(x) { return {open: false, left: null}; }
  }
  function leftTxt(m){ return m >= 60 ? Math.floor(m / 60) + "시간" + (m % 60 ? " " + (m % 60) + "분" : "") : Math.max(1, m) + "분"; }
  /* 화면의 선 값(g.line)이 20·50·200일선 중 어느 것인가 — 서버 기록의 마지막 선 값과 가장 가까운 것(0.4% 안일 때만 · 아니면 기록 없이) */
  function lineOf(g){
    var M = FH && FH.mk && FH.mk[g.key]; if (!M || !M.L || !(g.line > 0)) return null;
    var best = null;
    [1, 1.01].forEach(function(f){   // 1.01 = 「선보다 1% 위」로 적힌 선(절반만 담은 시장 · say.js _ease)
      if (best && best.d <= 0.4) return;
      Object.keys(M.L).forEach(function(w){ var v = M.L[w].v, d = Math.abs(v * f / g.line - 1) * 100; if (v > 0 && (!best || d < best.d)) best = {w: +w.slice(1), d: d, st: M.L[w]}; });
    });
    if (!best || best.d > 0.4) return null;
    best.yrs = Math.max(1, Math.round((Date.parse(M.last) - Date.parse(M.from)) / 31557600000)); best.year = FH.year || "";
    return best;
  }
  function pct(a, b){ return b > 0 ? Math.round(a / b * 100) : 0; }
  /* 과거 기록 한 줄 — 사례 5번 아래면 숫자를 내지 않음 */
  function histTxt(g, dir){
    var L = lineOf(g); if (!L) return "";
    var a = L.st[dir] || [], y = (L.st.y && L.st.y[dir]) || [], up = dir === "up";
    if (!(a[0] >= 5)) return "";
    var t = "지난 약 " + L.yrs + "년 " + L.w + "일선에 장중에 " + (up ? "올라선" : "내려선") + " 날 " + a[0] + "번 중 종가도 " + (up ? "위" : "아래") + "로 끝난 건 " + a[1] + "번(" + pct(a[1], a[0]) + "%)";
    if (up && g.hold && /3일/.test(g.hold) && a[2] != null) t += " · 그 뒤 3일 연속 위는 " + a[2] + "번";
    if (y[0] > 0) t += " · 올해 " + y[0] + "번 중 " + y[1] + "번";
    return t;
  }
  function store(){ try { return JSON.parse(localStorage.getItem(LSK)) || {}; } catch(x) { return {}; } }
  function save(o){ try { localStorage.setItem(LSK, JSON.stringify(o)); } catch(x) {} }
  /* 이 폰이 본 잠정 → 종가 판정 뒤 확정/뒤집힘 */
  function settle(G){
    var S = store(), P = S.p || {}, by = {}, ch = false, now = Date.now();
    G.forEach(function(g){ by[g.key] = g; });
    Object.keys(P).forEach(function(id){
      var p = P[id], g = by[p.k]; if (!g || g.share == null) return;
      var moved = p.dir === "up" ? g.share > p.from : g.share < p.from, res = null;
      if (moved) res = "ok"; else if (now > p.close + 3 * 3600000) res = "flip";   // 종가 뒤 3시간이 지나도 몫이 그대로면 뒤집힌 것(서버 판정은 마감 뒤 1시간 안에 옴)
      if (now > p.close + 4 * 86400000) res = res || "drop";
      if (!res) return;
      delete P[id]; ch = true;
      if (res === "drop") return;
      S.n = (S.n || 0) + 1; if (res === "flip") S.f = (S.f || 0) + 1;
      S.r = (S.r || []).concat([{k: p.k, dir: p.dir, res: res, from: p.from, to: g.share, line: p.line, t: now}]).slice(-6);
    });
    if (ch){ S.p = P; save(S); }
    return S;
  }
  function remember(g, dir, ck){
    if (!ck.open || ck.left == null || g.hold) return;   // 「3일 버티면」처럼 하루 종가로 안 끝나는 규칙은 확정/뒤집힘을 세지 않음
    var S = store(), P = S.p || (S.p = {}), id = g.key + ":" + dir;
    if (P[id] && Date.now() < P[id].close) return;
    P[id] = {k: g.key, dir: dir, from: g.share, line: g.line, close: Date.now() + ck.left * 60000}; save(S);
  }
  function model(){
    var G = grid().filter(function(g){ return g.share != null && g.key !== "nasdaq"; }); if (!G.length) return null;
    var S = settle(G), rows = [];
    G.forEach(function(g){
      var up = g.share < 100 && g.dist != null, dn = g.share > 0 && g.ddn != null, ck = clock(g.key), live = ck.open && !g.day;
      if (up && g.dist <= 0.05){ rows.push({g: g, dir: "up", over: true, live: live, ck: ck, d: g.dist}); if (live) remember(g, "up", ck); }
      else if (dn && g.ddn <= 0.05){ rows.push({g: g, dir: "dn", over: true, live: live, ck: ck, d: g.ddn}); if (live) remember(g, "dn", ck); }
    });
    if (!rows.length){   // 넘은 곳이 없으면 가장 가까운 위·아래 하나씩(1% 안일 때만 · 주문서 「다음 주문 후보」와 같은 고르기)
      var u = G.filter(function(g){ return g.share < 100 && g.dist != null; }).sort(function(a, b){ return a.dist - b.dist; })[0];
      var d = G.filter(function(g){ return g.share > 0 && g.ddn != null; }).sort(function(a, b){ return a.ddn - b.ddn; })[0];
      if (u && u.dist <= 1) rows.push({g: u, dir: "up", over: false, d: u.dist});
      if (d && d.ddn <= 1) rows.push({g: d, dir: "dn", over: false, d: d.ddn});
    }
    rows.sort(function(a, b){ return (b.live ? 1 : 0) - (a.live ? 1 : 0); });   // 지금 장이 열린 곳 먼저
    var res = (S.r || []).filter(function(x){ return Date.now() - x.t < 86400000; });
    return {rows: rows.slice(0, 3), res: res, n: S.n || 0, f: S.f || 0};
  }
  function html(M){
    var h = "";
    M.res.forEach(function(x){
      var nm = NM[x.k] || x.k, up = x.dir === "up";
      h += x.res === "ok"
        ? '<p class="jm-r ok"><b>✅ 확정</b> 장중에 선을 ' + (up ? "넘었던" : "내려갔던") + " " + e(nm) + " — 종가로 확정됐어요 · 주식 " + x.from + "% → " + x.to + "%</p>"
        : '<p class="jm-r fl"><b>↩ 뒤집힘</b> 장중에 선을 ' + (up ? "넘었던" : "내려갔던") + " " + e(nm) + " — 종가는 선 " + (up ? "아래" : "위") + "로 끝나 주식 " + x.from + "% 그대로예요</p>";
    });
    M.rows.forEach(function(r){
      var g = r.g, nm = NM[g.key] || g.name, up = r.dir === "up", hs = histTxt(g, r.dir), to = up ? (g.nxt != null ? g.nxt : 100) : (g.dnto != null ? g.dnto : null);
      if (r.over){
        var tail = r.live ? "종가까지 " + leftTxt(r.ck.left) : g.hold ? "아직 확인 중" : "종가 판정 기다리는 중";
        var need = g.hold ? e(g.hold) : up ? "종가가 선 위로 끝나야" : "종가가 선 아래로 끝나야";
        h += '<p class="jm-o"><b>⏳ 잠정</b> ' + e(nm) + (up ? " — 다시 사는 선(" : " — 줄이는 선(") + n0(g.line) + (up ? ")을 넘었어요" : ") 아래로 내려왔어요") + ' · <em>' + e(tail) + '</em>' +
          '<span>아직 확정이 아니에요 — ' + need + " " + (to != null ? "주식 " + g.share + "% → " + to + "%" : "몫이 바뀌어요") + "</span>" +
          (hs ? "<small>📜 " + e(hs) + "</small>" : "") + "</p>";
      } else if (hs){
        h += '<p class="jm-n">📏 ' + e(nm) + (up ? " 다시 사는 선" : " 줄이는 선") + "까지 " + r.d.toFixed(1) + "%<small>📜 " + e(hs) + "</small></p>";
      }
    });
    if (!h) return "";
    if (M.n > 0) h += '<p class="jm-t">이 폰이 장중에 본 잠정 ' + M.n + "번 중 종가에서 뒤집힌 건 " + M.f + "번</p>";
    return h + '<p class="jm-c">과거 기록은 지수 일봉 기준 · 앞날 보장 아님 · 매수·매도 권유 아님</p>';
  }
  function paint(){
    var card = D.querySelector(".pb-or"); if (!card) return;
    var M = model(), h = M ? html(M) : "", box = card.querySelector(".jm-box");
    if (!h){ if (box) box.remove(); return; }
    if (box && box.__h === h) return;
    if (!box){
      box = D.createElement("div"); box.className = "jm-box";
      var nx = [].filter.call(card.querySelectorAll(".pb-onx"), function(x){ return /다음 주문 후보/.test(x.textContent); })[0], a = card.querySelector(".pb-tg");
      if (nx) card.insertBefore(box, nx.nextSibling); else if (a) card.insertBefore(box, a); else card.appendChild(box);
    }
    box.__h = h; box.innerHTML = h;
  }
  window.__jam1231 = paint;
  var st = D.createElement("style");
  st.textContent = ".jm-box{margin:8px 0 2px;padding:9px 11px;border-radius:12px;background:rgba(245,158,11,.09);border:1px dashed rgba(245,158,11,.55);font-size:12.5px;line-height:1.55}" +
    ".jm-box p{margin:0 0 6px}.jm-box p:last-child{margin-bottom:0}" +
    ".jm-o b,.jm-r b{display:inline-block;margin-right:4px;padding:0 7px;border-radius:999px;background:#f59e0b;color:#1b1300;font-size:11.5px;font-weight:800}" +
    ".jm-r.ok b{background:#16a34a;color:#fff}.jm-r.fl b{background:#64748b;color:#fff}" +
    ".jm-o em{font-style:normal;font-weight:700;white-space:nowrap}" +
    ".jm-o span,.jm-box small{display:block;margin-top:2px;color:var(--sub);font-size:11.5px}" +
    ".jm-n{color:var(--sub)}.jm-t{color:var(--sub);font-size:11.5px}.jm-c{color:var(--sub);font-size:10.5px;opacity:.8}";
  (D.head || D.documentElement).appendChild(st);
  var tm = 0;
  function kick(){ if (tm) return; tm = setTimeout(function(){ tm = 0; if (D.querySelector(".pb-or")){ load(); paint(); } }, 200); }
  new MutationObserver(kick).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("DOMContentLoaded", kick);
  D.addEventListener("visibilitychange", function(){ if (!D.hidden) kick(); });
  setInterval(function(){ if (!D.hidden) kick(); }, 60000);
})();
;
__bk(106);
/* ======== ux0101.js ======== */
/* 🌫 1/1 A1/1-1 「묵은 숫자는 흐려진다」 (사용자 1/1 「네 추천대로」)
   ☎️ 고객 질문 답 중 근거 자료가 판정 기준일(say.json asof)보다 이틀 넘게 묵은 답만 흐리게:
   ① 🏠 「☎️ 오늘 고객이 물을 질문」 줄 → 그 질문 줄 밑에 「🌫 12/24 자료 기준 · 그 뒤 답 다시 안 씀」
   ② 💬 고객이 이렇게 물으면(질문 목록) → 그 답의 결론·미리보기가 흐려지고 숫자에 점선 밑줄 · 답 맨 위 칩(누르면 설명)
      · 📋 복사 단추 옆에 「묵은 답」 꼬리표 · 목록 머리에 「🌫 흐린 답 n개」 한 줄
   묵음 판정 = tools/say_check.py ⑩ 「근거 묵음」 자를 넓힘: 답을 쓴 날(at)이 기준일 전이고, 결론·근거 3개·근거 줄(src)에 적힌 날짜 중
   가장 늦은 날이 기준일 바로 앞 거래일(주말·한국 고정 휴장일 건너뜀)보다 앞이면 답 전체 · 아니면 날짜가 묵은 조각(근거 한 줄·결론)만.
   (say_check 는 근거 줄만 봐서 결론만 새로 고친 답도 묵음으로 잡음 — 예 「코스피 바닥」 결론은 12/30 종가) 답 글·숫자는 바꾸지 않음(색만). 새 자료로 답이 다시 써지면 저절로 또렷해짐.
   끄기: 그 폰만 localStorage.setItem("stale0101_off","1") · 완전히: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py */
(function(){
  var D = document, RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var ST = null, LT = 0, tm = 0;
  try { if (localStorage.getItem("stale0101_off") === "1") return; } catch(x) {}
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u){ return (typeof getJSON === "function" ? getJSON(u, {ttl: 300000}) : fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; }); }
  function key(s){ return String(s || "").replace(/[\s·.,!?'"「」()~…]/g, "").slice(0, 14); }
  function ymd(d){ return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var HOL = {"1-1": 1, "3-1": 1, "5-1": 1, "5-5": 1, "6-6": 1, "8-15": 1, "10-3": 1, "10-9": 1, "12-25": 1, "12-31": 1};   // say_check 가 holidays 패키지 없을 때 쓰는 표와 같음
  function prevTrading(ref){
    var d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
    while (d.getDay() === 0 || d.getDay() === 6 || HOL[(d.getMonth() + 1) + "-" + d.getDate()]) d.setDate(d.getDate() - 1);
    return d;
  }
  /* 근거 줄의 M/D 날짜들 → 가장 늦은 날 (기준일보다 뒤 달이면 지난해) · 「12/31 12:02」의 시각·「1,340원」 같은 숫자는 안 잡힘 */
  function lastSrc(src, ref){
    var re = /(^|[^\d\/])(1[0-2]|[1-9])\/(\d{1,2})(?![\d\/])/g, m, best = null;
    while ((m = re.exec(src))){
      var mo = +m[2], da = +m[3]; if (da < 1 || da > 31) continue;
      var d = new Date(ref.getFullYear() - (mo > ref.getMonth() + 1 ? 1 : 0), mo - 1, da);
      if (d.getMonth() !== mo - 1) continue;
      if (!best || d > best) best = d;
    }
    return best;
  }
  function build(say, qa){
    var asof = say && say.asof; if (!asof || !qa || !qa.items) return null;
    var ref = new Date(+asof.slice(0, 4), +asof.slice(5, 7) - 1, +asof.slice(8, 10)), prev = prevTrading(ref), out = {};
    var Q = window.qaKo ? (function(){ try { return window.qaKo(JSON.parse(JSON.stringify(qa))); } catch(x) { return qa; } })() : qa;
    function md(d){ return d ? (d.getMonth() + 1) + "/" + d.getDate() : ""; }
    function old(d){ return d && d < prev ? md(d) : null; }
    (Q.items || []).forEach(function(it, i){
      var raw = qa.items[i] || it;
      if (String(raw.at || "").slice(0, 10) >= asof) return;   // 기준일 뒤 다시 쓴 답은 봐줌(say_check 와 같음)
      /* 🔧 say_check 는 근거 줄(src)만 봄 → 답 글만 새로 고쳐 쓰고 근거 줄은 옛것인 답(예: 「코스피 바닥」 결론은 12/30 종가)까지 흐려짐
         → 결론·근거 3개·근거 줄 각각의 가장 늦은 날짜를 보고, 가장 새것마저 묵었을 때만 답 전체를 흐림 · 그 밖엔 묵은 조각만 */
      var dA = lastSrc(String(raw.a || ""), ref), dS = lastSrc(String(raw.src || ""), ref);
      var dP = (raw.pts || []).map(function(p){ return lastSrc(String((p && p.k) || "") + " " + String((p && p.t) || ""), ref); });
      var all = [dA, dS].concat(dP).filter(Boolean), L = null;
      all.forEach(function(d){ if (!L || d > L) L = d; });
      var v = {whole: !!(L && L < prev), d: md(L), ref: md(ref), at: String(raw.at || "").slice(5, 10).replace("-", "/"), a: old(dA), pts: dP.map(old)};
      if (!v.whole && !v.a && !v.pts.some(Boolean)) return;
      out[key(it.q)] = v; out[key(raw.q)] = v;
    });
    var n = 0; (Q.items || []).forEach(function(it){ var v = out[key(it.q)]; if (v && v.whole) n++; });
    return {map: out, n: n, t: Date.now()};
  }
  function load(){
    if (ST && Date.now() - ST.t > 1800000) ST = null;   // 30분마다 다시 봄(답이 새로 써지면 또렷해지게)
    if (ST || Date.now() - LT < 120000) return; LT = Date.now();
    Promise.all([gj(RM + "say.json"), gj(RM + "qa.json")]).then(function(r){
      return Promise.all([r[0] && r[0].asof ? r[0] : gj("archive/mb/market/say.json"), r[1] && r[1].items ? r[1] : gj("archive/mb/market/qa.json")]);
    }).then(function(r){ var s = build(r[0], r[1]); if (s){ ST = s; deco(); } }).catch(function(){});
  }
  function css(){
    if (D.getElementById("st0101c")) return;
    var s = D.createElement("style"); s.id = "st0101c";
    s.textContent =
      ".st0101-tag{display:inline-block;margin-top:3px;font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2);letter-spacing:-.1px}" +
      ".pb-qr.st0101 b{opacity:.62}" +
      "details.st0101>summary em,details.st0101 .qa-a,details.st0101 .qa-pts,details.st0101 .qa-act{opacity:.55;filter:saturate(.35)}" +
      "details.st0101 .qa-a{background:color-mix(in srgb,var(--sub,#9aa3b2) 12%,transparent)!important}" +
      ".st0101-n{text-decoration:underline dotted;text-underline-offset:3px;text-decoration-thickness:1.5px}" +
      ".st0101-chip{display:block;width:100%;text-align:left;margin:2px 0 8px;padding:8px 11px;border-radius:10px;border:1px dashed color-mix(in srgb,var(--sub,#9aa3b2) 60%,transparent);background:transparent;color:var(--text,#e8ecf3);font:inherit;font-size:13px;font-weight:700;line-height:1.45;cursor:pointer}" +
      ".st0101-chip small{display:block;font-weight:500;color:var(--sub,#9aa3b2);margin-top:3px;font-size:12px}" +
      ".st0101-cp{font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2)}" +
      ".qa-pts li.st0101-li,.qa-a.st0101-a{opacity:.55;filter:saturate(.35)}" +
      ".st0101-li-t{display:block;font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2);margin-top:2px}" +
      ".st0101-meta{font-size:12.5px!important;color:var(--sub,#9aa3b2)!important;margin:2px 0 8px!important}";
    D.head.appendChild(s);
  }
  /* 글 속 숫자에 점선 밑줄 (글자는 그대로 · 한 번만) */
  function dotNums(el){
    if (!el || el.dataset.st0101n) return; el.dataset.st0101n = "1";
    var w = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), ns = [], t;
    while ((t = w.nextNode())) if (/\d/.test(t.nodeValue)) ns.push(t);
    ns.forEach(function(n){
      var f = D.createDocumentFragment(), s = n.nodeValue, re = /[+\-−]?\d[\d,]*(?:\.\d+)?\s?(?:%p|%|bp|원|달러|배|일|개월|년)?/g, i = 0, m;
      while ((m = re.exec(s))){
        if (s.charAt(m.index - 1) === "/" || s.charAt(m.index + m[0].length) === "/" || /\/$/.test(m[0])) continue;   // 날짜(12/28 · 1/3)는 그대로
        if (m.index > i) f.appendChild(D.createTextNode(s.slice(i, m.index)));
        var sp = D.createElement("span"); sp.className = "st0101-n"; sp.textContent = m[0]; f.appendChild(sp); i = m.index + m[0].length;
      }
      if (i < s.length) f.appendChild(D.createTextNode(s.slice(i)));
      n.parentNode.replaceChild(f, n);
    });
  }
  function deco(){
    if (!ST || Date.now() - ST.t > 1800000){ if (D.querySelector(".pb-qr, details.qa-r")) load(); if (!ST) return; }
    css();
    var M = ST.map;
    D.querySelectorAll(".pb-qr:not([data-st0101])").forEach(function(b){
      b.dataset.st0101 = "1";
      var q = b.querySelector("b"), v = q && M[key(q.textContent)]; if (!v || !v.whole) return;   // 홈 줄에는 답 전체가 묵은 것만
      b.classList.add("st0101");
      var sp = b.querySelector("span") || b;
      var tg = D.createElement("span"); tg.className = "st0101-tag"; tg.textContent = "🌫 " + v.d + " 자료 기준 · 그 뒤 답 다시 안 씀";
      sp.appendChild(tg);
    });
    D.querySelectorAll("details.qa-r:not([data-st0101])").forEach(function(d){
      d.dataset.st0101 = "1";
      var sm = d.querySelector("summary"); if (!sm) return;
      var txt = ""; sm.childNodes.forEach(function(n){ if (n.nodeType === 3) txt += n.nodeValue; });
      var v = M[key(txt)]; if (!v) return;
      /* 묵은 조각만: 근거 3개 중 날짜가 다 묵은 줄 · 결론 글의 날짜가 묵었으면 결론 */
      var lis = d.querySelectorAll(".qa-pts > li");
      (v.pts || []).forEach(function(o, j){
        var li = lis[j]; if (!li || (!o && !v.whole)) return;
        if (o){ li.classList.add("st0101-li"); dotNums(li); var t = D.createElement("small"); t.className = "st0101-li-t"; t.textContent = "🌫 " + o + " 자료"; li.appendChild(t); }
      });
      if (!v.whole){
        var qa0 = d.querySelector(".qa-a"); if (v.a && qa0){ qa0.classList.add("st0101-a"); dotNums(qa0); }
        return;
      }
      d.classList.add("st0101");
      dotNums(d.querySelector(".qa-a")); dotNums(sm.querySelector("em"));
      var body = d.querySelector(".qa-body");
      if (body && !body.querySelector(".st0101-chip")){
        var c = D.createElement("button"); c.type = "button"; c.className = "st0101-chip";
        c.innerHTML = "🌫 이 답은 " + e(v.d) + " 자료 기준 · 그 뒤 답을 다시 안 썼어요<small hidden>결론·근거 3개·근거 줄에 적힌 날짜 중 가장 새것이 " + e(v.d) + " — 판정 기준일(" + e(v.ref) + ") 바로 앞 거래일보다 앞이에요" + (v.at ? " · 답을 쓴 때 " + e(v.at) : "") + ". 흐린 숫자(점선)는 지금 값과 다를 수 있으니 고객에게 읽기 전에 지금 값을 확인하세요. 다음 시황 갱신 때 답이 다시 써지면 저절로 또렷해져요.</small>";
        c.addEventListener("click", function(ev){ ev.stopPropagation(); var s = c.querySelector("small"); if (s) s.hidden = !s.hidden; });
        body.insertBefore(c, body.firstChild);
      }
      var bt = d.querySelector(".qa-btn");
      if (bt && !bt.querySelector(".st0101-cp")){ var k = D.createElement("span"); k.className = "st0101-cp"; k.textContent = "🌫 묵은 답 — 보내기 전 숫자 확인"; bt.appendChild(k); }
    });
    var meta = D.querySelector(".qa-meta");
    if (meta && ST.n && !(meta.nextElementSibling && meta.nextElementSibling.classList.contains("st0101-meta")) && D.querySelector("details.qa-r.st0101")){
      var p = D.createElement("p"); p.className = "st0101-meta";
      p.textContent = "🌫 흐린 답 " + ST.n + "개 = 근거가 판정 기준일보다 이틀 넘게 묵은 답 · 또렷한 답은 그대로 읽어도 되는 답";
      meta.parentNode.insertBefore(p, meta.nextSibling);
    }
  }
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; deco(); }, 180); }).observe(D.documentElement, {childList: true, subtree: true});
  setTimeout(deco, 1500);
})();
;
__bk(107);
/* ======== ux0101b.js ======== */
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
;
__bk(108);
/* ======== split.js ======== */
/* CH Investing — 🧩 오늘 화면 나누기 (12/02 사용자 「오늘 칸을 좀 심플하게 · 옆에 한 장은 별거 없으니 어디 합치고 · 시장/종목 카테고리를 만들어 오늘의 기능을 분산」 → 「네 뜻대로 진행」)
   아래 탭: 🏠 오늘 · 🌐 시장 · 🔍 종목 · 📝 제안서(+고객에게 한 장·포트 진단) · 🛍️ 상품   (nav2.js GROUPS)
   🏠 오늘(#home)  = 판정 한 문장 · 코스피/코스닥 · 💰 100만원 · 📨 고객에게 한 장 · 시장/종목 입구 두 줄 · 내 바로가기
   🌐 시장(#mkt)   = 왜 올랐나 · 지수 등락 · 오늘 바뀔 수 있는 곳 · 13곳 한 판·경주 · 규칙 통장 · 이번 주 · 근거 더 보기 · 오늘 자세히 보기
   👀 종목(#stk)   = 눈여겨볼 종목 · 내 종목 · 크게 움직인 대형주
   세 칸은 같은 오늘 화면(cur = "home")을 그리고 html[data-hp] 로 보이는 칸만 바꿈 — 기능·숫자는 그대로(지운 것 없음), 칸을 그리는 스크립트도 그대로.
   💬 고객이 이렇게 물으면은 📝 제안서 › 고객에게 한 장 안에 이미 있어 오늘 화면에선 뺌. */
(function(){
  var MKT_IN = ".say-ixt,.ezq,.ezk,.ezg-old,.ezg-fold,.ezg-oldb,.say-why";          // #sayhero 안 시장 칸
  var MKT_OUT = "#saylist,#mncal,#ezmore,#hmbody,#ezhero,#jobmap,#ezrows,#mo19";     // #main 아래 시장 칸
  var STK = "#pickbox,#mnwl,#mnwhy";
  var TODAY = ".say-head,.ez-mix,.say-cta,#hpgo,#x18home,#msbar";
  function pre(sel, root){ return sel.split(",").map(function(s){ return root + " " + s; }).join(","); }
  var R = "html[data-ez=easy][data-hp=today] #main", RM = "html[data-ez=easy][data-hp=mkt] #main", RS = "html[data-ez=easy][data-hp=stk] #main";   // 🔧 12/2 자가 업그레이드: 쉬운 화면에서만 나눔 — ☰ 전체 메뉴(자동 검진 브라우저)는 옛 홈(#hmbody)이 통째로 숨어 #home 50자·#stk 빈 화면이 되던 것
  var st = document.createElement("style");
  st.textContent =
    /* 🏠 오늘: 시장·종목 칸 숨김 */
    pre(MKT_IN, R + " #sayhero") + "," + pre(MKT_OUT, R) + "," + pre(STK, R) + "," + R + " #mnqa{display:none!important}" +
    /* 🌐 시장: 오늘 위주 칸·종목 칸 숨김 · 모르는 새 칸도 숨김(아래 허용 목록만) */
    pre(".say-head,.ez-mix,.say-cta", RM + " #sayhero") + "," + pre("#hpgo,#x18home,#msbar,#mnwl,#mnwhy,#mnqa", RM) + "," +
    RM + " > :not(#mk24):not(#sayhero):not(#saylist):not(#mnbox):not(#ezmore):not(#hmbody):not(#ezhero):not(#jobmap):not(#ezrows):not(#mo19):not(#stabbar):not(.loading):not(.wow-sk):not(.hero){display:none!important}" +
    /* 👀 종목: 종목 칸만 */
    RS + " > :not(#pickbox):not(#mnbox):not(#stabbar):not(.loading):not(.wow-sk):not(.hero){display:none!important}" +
    pre("#mncal,#mnqa", RS) + "{display:none!important}" +
    /* 🌐 시장 칸 안 순서: 왜 올랐나 → 지수 → 바뀔 수 있는 곳 → 13곳 한 판 → 규칙 통장 */
    RM + " #sayhero>.say-top{order:0!important}" + RM + " #sayhero>.say-why{order:1!important;margin-bottom:4px}" + RM + " #sayhero>.say-ts{order:2!important}" +
    RM + " #sayhero>.say-ixt{order:3!important}" + RM + " #sayhero>.ezq{order:4!important}" + RM + " #sayhero>.ezg-old{order:5!important}" +
    RM + " #sayhero>.ezg-fold,"+ RM + " #sayhero>.ezg-oldb{order:6!important}" + RM + " #sayhero>.ezk{order:7!important}" + RM + " #sayhero>:not(.say-top):not(.say-why):not(.say-ts):not(.say-ixt):not(.ezq):not(.ezg-old):not(.ezg-fold):not(.ezg-oldb):not(.ezk){order:8}" +
    RM + " #saylist{order:2!important}" + RM + " #mnbox{order:3!important}" + RS + " #mnbox{order:3!important}" + RS + " #pickbox{order:1!important}" +
    /* 오늘 → 시장·종목 입구 두 줄 */
    RS + " #mnbox .ez-f>h3::after{display:none!important}" +
    "#hpgo{order:1;margin:0 0 12px;background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden}" +
    "#hpgo button{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;border-top:1px solid var(--line);font:inherit;color:var(--text);text-align:left;padding:12px 14px;cursor:pointer;min-height:56px}" +
    "#hpgo button:first-child{border-top:0}" +
    "#hpgo .hg-i{flex:0 0 auto;font-size:20px;line-height:1}" +
    "#hpgo .hg-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}" +
    "#hpgo .hg-t b{font-size:15.5px;font-weight:800;line-height:1.35}" +
    "#hpgo .hg-t span{font-size:13px;color:var(--sub);line-height:1.45;word-break:keep-all;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}" +
    "#hpgo .hg-a{flex:0 0 auto;color:var(--sub);font-size:18px}" +
    "#hpgo .hg-n{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:rgba(49,130,246,.12);color:#3182f6;font-size:12px;font-weight:800;vertical-align:1px}";
  document.head.appendChild(st);
  if (!document.documentElement.getAttribute("data-hp")) document.documentElement.setAttribute("data-hp", "today");

  function ck(){ return window.curKey ? window.curKey() : window.cur; }
  function txt(sel){ var el = document.querySelector(sel); return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  /* ── 🏠 오늘 → 시장·종목 입구 ── */
  function teaser(){
    if (window.cur !== "home") return;
    var sh = document.getElementById("sayhero"); if (!sh || !sh.parentNode) return;
    var box = document.getElementById("hpgo");
    if (!box){ box = document.createElement("section"); box.id = "hpgo"; box.setAttribute("data-noemo", "1"); box.className = "no-clp";
      box.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-hpgo]"); if (!b) return; ev.stopPropagation(); if (typeof window.go === "function") window.go(b.getAttribute("data-hpgo")); }); }
    if (box.previousElementSibling !== sh) sh.insertAdjacentElement("afterend", box);
    var q = txt("#sayhero .ezq .ezp-h"), why = txt("#sayhero .say-why .say-bw p"), nq = (/(\d+)\s*곳/.exec(q) || [])[1];
    var pk = txt("#pickbox .pk-h span"), ix = txt("#sayhero .say-ixt span");
    var m1 = why ? "🧠 " + why : (ix ? "나머지 11곳 · " + ix : "13곳 한 판 · 규칙 통장 · 왜 올랐나");
    var m2 = pk || "눈여겨볼 종목 · 내 종목 · 크게 움직인 대형주";
    var h = '<button type="button" data-hpgo="mkt"><span class="hg-i">🌐</span><span class="hg-t"><b>시장 13곳' + '' + '</b><span>' + e(m1) + '</span></span><span class="hg-a">›</span></button>' +
            '<button type="button" data-hpgo="stk"><span class="hg-i">👀</span><span class="hg-t"><b>오늘 눈여겨볼 종목</b><span>' + e(m2) + '</span></span><span class="hg-a">›</span></button>';
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }

  /* ── 칸에 들어가면 주요 카드는 펼쳐서 (한 번만 · 사용자가 접으면 그대로) ── */
  var DONE = {};
  function openOnce(key, sel, isOpen){
    if (DONE[key]) return; var b = document.querySelector(sel); if (!b) return;
    DONE[key] = 1; if (isOpen(b)) return;
    var y = window.scrollY; try { b.click(); } catch(x) {}
    if (y < 5) setTimeout(function(){ window.scrollTo(0, 0); }, 30);
  }
  function autoOpen(){
    if (window.cur !== "home") return;
    var hp = window.__hp;
    /* 🧊 12/24 냉정 분석 13차 — 🗺 13곳 지도(mkt1224.js)가 생겨 🧮 13곳 한 판을 저절로 펼치지 않음(5.8장 → 접힌 한 줄 · 누르면 그대로 열림) */
    if (hp === "stk"){
      openOnce("pk", "#pickbox .pk-h", function(b){ return b.classList.contains("on"); });
      mnOpen();
    }
  }
  /* 👀 종목 칸: 내 종목·대형주 카드는 늘 펼침 — 제목을 누르면 꼬마 설명이 떠서(제목 = 설명) 누르기 대신 펼친 표시(ez-x)를 붙여 둠.
     접기 스크립트(ux1105c mnFold)가 떼면 그 자리에서 다시 붙임(그리기 전이라 깜빡임 없음) */
  function mnOpen(){ if (window.__hp !== "stk") return; ["mnwl", "mnwhy"].forEach(function(id){ var c = document.getElementById(id); if (c && !c.classList.contains("ez-x")) c.classList.add("ez-x"); }); }
  try { new MutationObserver(function(){ mnOpen(); }).observe(document.getElementById("main") || document.body, {attributes: true, attributeFilter: ["class"], subtree: true}); } catch(x) {}
  var T = 0;
  window.__hpOn = function(){ clearTimeout(T); var n = 0; (function f(){ teaser(); autoOpen(); if (++n < 25) T = setTimeout(f, 400); })(); };
  var hpX = 0, hprun = function(){ clearTimeout(window.__hpMo); clearTimeout(hpX); hpX = 0; try { teaser(); autoOpen(); } catch(x) {} }; /* ⚡ 12/31 「조용해지면 그림」이 화면이 계속 바뀌는 동안(오늘 화면 다시 그릴 때 1초쯤) 내내 밀리던 것 → 밀려도 0.18초 안에는 한 번 */ try { new MutationObserver(function(){ clearTimeout(window.__hpMo); window.__hpMo = setTimeout(hprun, 200); if (!hpX) hpX = setTimeout(hprun, 240); })
    .observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  var G0 = window.go;   // 처음 그릴 때(#mkt·#stk 로 바로 열기 포함)도 펼치기
  if (typeof G0 === "function"){ var gw = function(k){ var r = G0.apply(this, arguments); try { if (window.cur === "home") window.__hpOn(); } catch(x) {} return r; }; for (var p in G0) gw[p] = G0[p]; try { window.go = gw; go = gw; } catch(x) {} }
  setTimeout(function(){ try { if (window.cur === "home") window.__hpOn(); } catch(x) {} }, 300);

  /* ── 다른 칸에 있는 카드로 가라고 하면(알림·고객 질문·메뉴 찾기) 그 칸으로 저절로 ── */
  function hpOf(el){
    if (!el || !el.closest || !el.closest("#main")) return null;
    if (el.closest(STK)) return "stk";
    if (el.closest(MKT_OUT) || el.closest(pre(MKT_IN, "#sayhero"))) return "mkt";
    if (el.closest(pre(".say-head,.ez-mix,.say-cta", "#sayhero")) || el.closest("#hpgo,#x18home,#msbar")) return "home";
    return null;
  }
  function follow(el){ if (window.cur !== "home") return; var h = hpOf(el); if (h && h !== ck() && typeof window.go === "function") window.go(h); }
  window.__hpFollow = follow;
  var SIV = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function(){ try { if (!this.offsetParent) follow(this); } catch(x) {} return SIV.apply(this, arguments); };
  var GT = window.goTo;
  if (typeof GT === "function") window.goTo = function(tab, anchor){
    if ({home: 1, mkt: 1, stk: 1}[tab] && window.cur === "home" && ck() !== tab && !anchor && typeof window.go === "function") window.go(tab);
    if (anchor && (tab === "home" || tab === "mkt" || tab === "stk")){ var t0 = Date.now(); (function f(){ var el = document.getElementById(anchor); if (el){ follow(el); return; } if (Date.now() - t0 < 8000) setTimeout(f, 120); })(); }
    return GT.apply(this, arguments);
  };
})();
;
__bk(109);
/* ======== mkt1224.js ======== */
/* CH Investing — 🧊 12/24 냉정 분석 13차 「🌐 시장 탭」 (사용자 「다 진행해」)
   진단: 한눈에 5.8장 · 같은 13곳이 4번(나머지 11곳·🏁 경주·🧮 한 판·시장별 자세히) · 결론 없음 · 그림 없음 · 「이번 주 신호 없음」 11줄
   넣은 것 (새 판정·새 예측 없음 — say.js 의 window.__ezE(grid·race·ix) 숫자 그대로):
     ① 오늘 시장 한 문장 — 다시 사는 선·줄이는 선 1% 안에 온 시장이 있으면 그게 머리 문장
     ② 🌙 24시간 릴레이 — 미국 → 한국 → 일본 → 중국·홍콩 (시계 기준 · 자료가 오늘 것이 아니면 날짜 표시)
     ③ 🗺 13곳 색 지도 ⇄ 📋 표 — 13곳은 이 카드 한 번만 (색 = 오늘 등락 · 아래 막대 = 주식 몫 · 점선 테두리 = 선에 걸침)
     ④ 📄 시장 한 장 — 타일·줄을 누르면 아래에서 올라옴 (1년 종가 + 50일 평균 + 규칙 선 · 주식 몫 · 바닥 · 이번 주 · 센 업종·종목)
     ⑤ 📈 달라진 것 — 최근 주식 몫이 바뀐 곳 · 힘 순서 닷새 전과 견줌
     ⑥ 🌍 왜 움직였나 나라 탭 — 🇰🇷 는 기존 「오늘 왜 올랐나」 그대로 · 🇺🇸🇯🇵🇨🇳🇭🇰 는 archive/x/trend.json 의 now
     ⑦ 📨 오늘 세계 시장 한 장 — 색 지도 그대로 그림 저장·공유 (앱 이름 없음 · 고객 이름 칸)
   예전 칸(🧮 13곳 한 판·🏁 경주·시장별 자세히)은 지우지 않고 맨 아래 접힌 채 그대로 (split.js 가 저절로 펼치던 것만 끔).
   자료: archive/x/pb_today.json(hist·ladder·orders) · trend.json · live_ix.json(week) — 못 받으면 그 칸만 빠짐
   끄기: index.html 📦list 에서 mkt1224.js 줄 빼고 python3 tools/bundle.py */
(function(){
  var NAT = {kospi: "KR", kosdaq: "KR", sp500: "US", nasdaq: "US", sox: "US", nikkei: "JP", shanghai: "CN", shenzhen: "CN", star50: "CN", chinext: "CN", hsi: "HK", hscei: "HK", hstech: "HK"};
  var NN = {KR: "🇰🇷 한국", US: "🇺🇸 미국", JP: "🇯🇵 일본", CN: "🇨🇳 중국", HK: "🇭🇰 홍콩"};
  var MAPORD = ["kospi", "kosdaq", "sp500", "nasdaq", "sox", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech"];
  var LVT = ["아직 아님", "바닥 근처", "가능성 높아짐", "다지는 중"], LVI = ["⚪", "🟠", "🟡", "🟢"];
  var RG = {A: "크게 오른 뒤 급하게 빠진 자리", B: "하락장 자리", C: "조정 자리", D: "고점 근처"}, BASE = {A: "48~54", B: "50~52", C: "53", D: "56"};
  var PB = null, TR = null, WK = null, VIEW = "map", SORT = 0, WHY = null, LAST = "", SH = null;
  try { VIEW = localStorage.getItem("mk24_view") === "tbl" ? "tbl" : "map"; SORT = +(localStorage.getItem("mk24_sort") || 0) || 0; } catch(_) {}
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (v > 0.049 ? "+" : v < -0.049 ? "−" : "") + a + "%"; }
  function n0(v){ return v == null ? "–" : Number(v).toLocaleString("ko-KR", {maximumFractionDigits: v < 1000 ? 1 : 0}); }
  function won(p){ return (p >= 0 ? "+" : "−") + Math.abs(Math.round(p)) + "만원"; }
  function cl(v){ return v > 0.049 ? "up" : v < -0.049 ? "dn" : ""; }
  function md(s){ var m = /(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? (+m[2]) + "/" + (+m[3]) : (s || ""); }
  function isMkt(){ return document.documentElement.getAttribute("data-hp") === "mkt" && window.cur === "home"; }
  function E_(){ return window.__ezE || null; }
  function G(k){ var E = E_(); if (!E || !E.grid) return null; for (var i = 0; i < E.grid.length; i++) if (E.grid[i].key === k) return E.grid[i]; return null; }

  function get(u){ return fetch(u + "?t=" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); }
  function load(){
    get("archive/x/pb_today.json").then(function(j){ if (j){ PB = j; paint(); } });
    get("archive/x/trend.json").then(function(j){ if (j && j.mk){ TR = j.mk; paint(); } });
    get("archive/x/live_ix.json").then(function(j){ if (j && j.week){ WK = j.week; paint(); } });
  }

  /* 선에 걸친 곳 — 규칙 선(다시 사는 선·줄이는 선)까지 1% 안 */
  function edgeOf(g){
    if (!g || g.share == null) return null;
    if (g.share < 100 && g.dist != null){ if (g.dist <= 0.05) return {t: "선 넘음", d: 0, up: 1}; if (g.dist <= 1) return {t: "선까지 " + g.dist.toFixed(1) + "%", d: g.dist, up: 1}; }
    if (g.share >= 100 && g.ddn != null && g.ddn >= 0 && g.ddn <= 1) return {t: "줄이는 선까지 " + g.ddn.toFixed(1) + "%", d: g.ddn, up: 0};
    return null;
  }
  function head(E){
    var R = (E.race || []), up = [], dn = [];
    R.forEach(function(x){
      if (!x.full && x.dist != null && x.dist <= 1) up.push(x);
      else if (x.full && x.ddn != null && x.ddn >= 0 && x.ddn <= 1) dn.push(x);
    });
    var h = "", s = "";
    if (up.length){
      h = up.slice(0, 3).map(function(x){ return x.name + " " + (x.dist <= 0.05 ? "선 넘음" : x.dist.toFixed(1) + "%"); }).join(" · ") + " — 다시 사는 선 바로 앞";
      s = "오늘 종가가 선 위로 확인되면 규칙상 주식 몫이 늘어요" + (dn.length ? " · " + dn.map(function(x){ return x.name; }).join("·") + "은 줄이는 선 근처" : "");
    } else if (dn.length){
      h = dn.slice(0, 3).map(function(x){ return x.name + " " + x.ddn.toFixed(1) + "%"; }).join(" · ") + " — 줄이는 선 바로 위";
      s = "오늘 종가가 선 아래로 확인되면 규칙상 주식 몫이 줄어요";
    } else if (E.pick){ h = E.pick.h; s = E.pick.s || ""; }
    else { h = E.h1 || ""; s = E.h2 || ""; }
    var g = E.grid || [], nu = 0, nd = 0, ns = 0, ne = 0;
    g.forEach(function(x){ if (x.chg > 0.049) nu++; else if (x.chg < -0.049) nd++; if (x.share > 0) ns++; }); ne = up.length + dn.length;
    return {h: h, s: s, hot: up.length + dn.length > 0, chips: [["오른 곳", nu, "up"], ["내린 곳", nd, "dn"], ["주식 담는 곳", ns, ""], ["선에 걸친 곳", ne, ne ? "hot" : ""]], n: g.length};
  }

  /* 🌙 릴레이 — 시계로만 판단(공휴일은 모름) → 열릴 시간인데 자료가 오늘 것이 아니면 날짜를 그대로 보임 */
  var SES = [["US", "🇺🇸", "미국", "America/New_York", 570, 960, 0, 0, ["sp500"]], ["KR", "🇰🇷", "한국", "Asia/Seoul", 540, 930, 0, 0, ["kospi"]],
             ["JP", "🇯🇵", "일본", "Asia/Tokyo", 540, 930, 690, 750, ["nikkei"]], ["CH", "🇨🇳", "중국·홍콩", "Asia/Shanghai", 570, 960, 720, 780, ["shanghai", "hsi"]]];
  function clock(tz){ try { var p = {}; new Intl.DateTimeFormat("en-US", {timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false}).formatToParts(new Date()).forEach(function(x){ p[x.type] = x.value; });
    return {wd: p.weekday, m: (+p.hour % 24) * 60 + +p.minute}; } catch(x) { return null; } }
  function relay(E){
    var ixm = {}; (E.ix || []).forEach(function(x){ ixm[x.key] = x; });
    return '<div class="mk-rl" aria-label="24시간 릴레이">' + SES.map(function(s){
      var c = clock(s[3]), st = "", on = false;
      if (c){ var wk = c.wd === "Sat" || c.wd === "Sun";
        if (wk) st = "주말"; else if (c.m < s[4]) st = "열기 전"; else if (c.m >= s[5]) st = "마감"; else if (s[6] && c.m >= s[6] && c.m < s[7]) st = "점심"; else { st = "열림"; on = true; } }
      var vs = s[8].map(function(k){ return ixm[k]; }).filter(Boolean);
      if (on && vs.length && vs.every(function(v){ return v.day; })){ on = false; st = "자료 " + vs[0].day; }
      var v = vs.map(function(x){ return '<b class="' + cl(x.chg) + '">' + (vs.length > 1 ? '<i>' + e(x.name.replace("종합", "")) + '</i> ' : '') + sg(x.chg) + '</b>'; }).join("");
      return '<span class="mk-rs' + (on ? " on" : "") + '"><em>' + s[1] + " " + s[2] + '</em><small>' + (on ? '<u></u>' : '') + e(st || "–") + '</small>' + (v || '<b>–</b>') + '</span>';
    }).join('<i class="mk-ra" aria-hidden="true">›</i>') + '</div>';
  }

  /* 🗺 색 지도 */
  function tint(chg){ if (chg == null || Math.abs(chg) < 0.05) return "background:var(--panel2)"; var a = 0.1 + Math.min(3, Math.abs(chg)) / 3 * 0.5; return "background:rgba(" + (chg > 0 ? "229,72,77," : "49,130,246,") + a.toFixed(2) + ")"; }
  function mapHtml(E){
    var h = '<div class="mk-map">';
    MAPORD.forEach(function(k){ var g = G(k); if (!g) return;
      var ed = edgeOf(g), sh = g.share == null ? null : Math.max(0, Math.min(100, g.share));
      h += '<button type="button" class="mk-t' + (k === "kospi" || k === "kosdaq" ? " big" : "") + (ed ? " edge" : "") + '" data-mk24="' + k + '" style="' + tint(g.chg) + '">' +
        '<span class="mk-tn">' + e(g.name) + '</span><b class="' + cl(g.chg) + '">' + sg(g.chg) + '</b>' +
        '<small>' + (ed ? '<em>' + e(ed.t) + '</em>' : sh == null ? "" : "주식 " + sh + "%") + '</small>' +
        '<u aria-hidden="true"><i style="width:' + (sh || 0) + '%"></i></u></button>';
    });
    var old = {}, on = 0; (E.grid || []).forEach(function(g){ if (g.day){ old[g.day] = 1; on++; } });
    h += '<span class="mk-lg"><span><i class="a"></i>오름 <i class="b"></i>내림</span><span><i class="c"></i>주식 몫</span><span><i class="d"></i>선에 걸침</span></span></div>';
    if (on) h += '<span class="mk-nt">🕘 ' + on + '곳은 오늘 값이 아직 없어 ' + e(Object.keys(old).sort().join("·")) + ' 종가 등락이에요 (누르면 날짜가 보여요)</span>';
    return h;
  }
  var SORTS = ["선 가까운 순", "등락", "주식 몫", "🎲 이익%"];
  function tblHtml(E){
    var A = (E.grid || []).slice();
    A.sort(function(a, b){
      if (SORT === 1) return (b.chg == null ? -99 : b.chg) - (a.chg == null ? -99 : a.chg);
      if (SORT === 2) return (b.share || 0) - (a.share || 0) || a.i - b.i;
      if (SORT === 3) return (b.up6 == null ? -1 : b.up6) - (a.up6 == null ? -1 : a.up6);
      var fa = a.share >= 100, fb = b.share >= 100; if (fa !== fb) return fa ? 1 : -1;
      return (a.dist == null ? 999 : a.dist) - (b.dist == null ? 999 : b.dist) || a.i - b.i;
    });
    var h = '<div class="mk-ss" role="tablist">' + SORTS.map(function(n, i){ return '<button type="button" role="tab" aria-selected="' + (i === SORT) + '" class="' + (i === SORT ? "on" : "") + '" data-mk24s="' + i + '">' + n + '</button>'; }).join("") + '</div>' +
      '<div class="mk-r mk-rh" aria-hidden="true"><span>시장</span><span>오늘</span><span>주식 몫</span><span>' + (SORT === 3 ? "6개월 이익" : "선까지") + '</span></div>';
    h += A.map(function(g){
      var ed = edgeOf(g), last = SORT === 3 ? (g.up6 == null ? "–" : Math.round(g.up6) + "%") : g.share >= 100 ? (g.ddn != null ? "위 " + Math.max(0, g.ddn).toFixed(1) + "%" : "다 담음") : g.dist == null ? "–" : g.dist <= 0.05 ? "넘음" : g.dist.toFixed(1) + "%";
      return '<button type="button" class="mk-r' + (ed ? " edge" : "") + '" data-mk24="' + g.key + '"><span class="mk-n"><b>' + e(g.name) + '</b>' + (g.lv != null ? '<small>' + LVI[g.lv] + " " + LVT[g.lv] + '</small>' : '') + '</span>' +
        '<span class="mk-c ' + cl(g.chg) + '">' + sg(g.chg) + (g.day ? '<i>' + e(g.day) + '</i>' : '') + '</span>' +
        '<span class="mk-s"><b>' + (g.share == null ? "–" : g.share + "%") + '</b><u><i style="width:' + Math.max(0, Math.min(100, g.share || 0)) + '%"></i></u></span>' +
        '<span class="mk-d">' + e(last) + '</span></button>';
    }).join("");
    return h;
  }
  function weekOf(k){
    if (!WK) return null;
    var kk = k === "sp500" ? "us" : k, mk = (WK.mk || {})[kk], kr = (k === "kospi" || k === "kosdaq") && WK[k] && WK[k].alike;
    if (kr){ var on = []; if (WK.d2) on.push("S&P500 닷새 " + sg(WK.sp.chg5)); if (WK.d5) on.push("미 반도체 닷새 " + sg(WK.sox.chg5));
      if (on.length) return {on: 1, t: "🌤 이번 주 위쪽 우세", s: on.join(" · ") + " → 비슷한 자리에서 닷새 뒤 오른 날 100번 중 " + (WK.d2 ? "55~68" : "54~59") + "번 (평소 46~50번)"};
      return {on: 0, t: "⛅ 이번 주 신호 없음", s: "S&P500 닷새 " + sg(WK.sp.chg5) + " · 미 반도체 닷새 " + sg(WK.sox.chg5) + " — 반반 쪽"}; }
    if (!mk || !RG[mk.rg]) return null;
    return {on: 0, t: "⛅ 이번 주 검증된 신호 없음", s: "고점에서 " + Math.abs(Math.round(mk.dd)) + "% 내려온 " + RG[mk.rg] + " · 이런 자리에서 닷새 뒤 오른 날 100번 중 " + BASE[mk.rg] + "번"};
  }
  function weekLine(E){
    if (!WK) return "";
    var on = [], off = 0; (E.grid || []).forEach(function(g){ if (g.key === "nasdaq") return; var w = weekOf(g.key); if (!w) return; if (w.on) on.push(g.name); else off++; });
    if (!on.length) return '<p class="mk-wk">⛅ 이번 주 검증된 신호가 켜진 시장은 없어요</p>';
    var w = weekOf(NAT[on[0]] ? on[0] : "kospi") || weekOf("kospi");
    return '<p class="mk-wk on"><b>🌤 이번 주 위쪽 우세 · ' + e(on.join("·")) + '</b>' + (w ? e(w.s) : "") + '<small>한국에서만 검증 통과 · 나머지 ' + off + '곳은 신호 없음 · 규칙은 그대로 · 앞날 보장 아님</small></p>';
  }

  /* 📈 달라진 것 */
  function rankAt(off){   // pb_today.py ladder_now 와 같은 식 — (3·6·12개월 수익률) ÷ 3
    if (!PB || !PB.hist) return null; var L = [];
    MAPORD.forEach(function(k){ var c = PB.hist[k] && PB.hist[k].c; if (!c) return; var n = c.length - 1 - off; if (n - 252 < 0) return;
      L.push({k: k, s: ((c[n] / c[n - 63] - 1) + (c[n] / c[n - 126] - 1) + (c[n] / c[n - 252] - 1)) / 3}); });
    if (L.length < 10) return null; L.sort(function(a, b){ return b.s - a.s; }); var o = {}; L.forEach(function(x, i){ o[x.k] = i + 1; }); return o;
  }
  function diffHtml(E){
    if (!PB) return "";
    var rows = [], nm = function(k){ var g = G(k); return g ? g.name : k; };
    try { var td = new Date(), lim = new Date(td.getTime() - 8 * 864e5).toISOString().slice(0, 10);
      var gp = {}, gk = [];
      ((PB.orders && PB.orders.last) || []).filter(function(o){ return o.d >= lim; }).forEach(function(o){ var k = o.d + "|" + o.from + "|" + o.to; if (!gp[k]){ gp[k] = {o: o, n: []}; gk.push(k); } gp[k].n.push(nm(o.k)); });
      gk.slice(0, 3).forEach(function(k){ var o = gp[k].o;
        rows.push('<span class="mk-df"><em class="' + (o.to > o.from ? "up" : "dn") + '">' + (o.to > o.from ? "늘림" : "줄임") + '</em><span><b>' + e(gp[k].n.join(" · ")) + '</b> 주식 몫 ' + o.from + '% → ' + o.to + '%</span><small>' + md(o.d) + '</small></span>'); });
    } catch(x) {}
    try { var a = rankAt(0), b = rankAt(5), L = PB.ladder && PB.ladder.rows, same = a && L && L.every(function(r){ return a[r.k] === r.rank; });
      if (a && b && same){ var mv = MAPORD.filter(function(k){ return a[k] && b[k] && a[k] !== b[k]; }).map(function(k){ return {k: k, a: a[k], b: b[k]}; }).sort(function(x, y){ return Math.abs(y.b - y.a) - Math.abs(x.b - x.a); }).slice(0, 3);
        if (mv.length) mv.forEach(function(m){ rows.push('<span class="mk-df"><em class="' + (m.a < m.b ? "up" : "dn") + '">' + (m.a < m.b ? "▲" : "▼") + '</em><span><b>' + e(nm(m.k)) + '</b> 힘 순서 ' + m.b + '위 → ' + m.a + '위</span></span>'); });
        else rows.push('<span class="mk-df"><em>＝</em>힘 순서는 닷새 전과 같아요 <small>1위 ' + e(nm(L[0].k)) + '</small></span>'); }
    } catch(x) {}
    if (!rows.length) return "";
    return '<div class="mk-card"><div class="mk-hh"><b>📈 달라진 것</b><span>최근 일주일</span></div>' + rows.join("") + '<span class="mk-nt">힘 순서 = 3·6·12개월 수익률 평균으로 줄 세운 것 · 닷새 전과 견줌 (사실 표시 · 규칙 아님)</span></div>';
  }

  /* 🌍 왜 움직였나 나라 탭 */
  function whyDefault(){ var c = clock("Asia/Seoul"); return c && c.m < 540 ? "US" : "KR"; }
  function whyHtml(){
    var cur = WHY || whyDefault(), tabs = ["KR", "US", "JP", "CN", "HK"];
    document.documentElement.setAttribute("data-mkwhy", cur);
    var h = '<div class="mk-card mk-why' + (cur === "KR" ? " kr" : "") + '"><div class="mk-hh"><b>🌍 왜 움직였나</b><span>나라를 골라요</span></div><div class="mk-wt" role="tablist">' + tabs.map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === cur) + '" class="' + (k === cur ? "on" : "") + '" data-mk24w="' + k + '">' + NN[k] + '</button>'; }).join("") + '</div>';
    if (cur !== "KR"){
      var N = TR && TR[cur] && TR[cur].now;
      if (!N) h += '<p class="mk-nt">아직 자료를 못 받았어요</p>';
      else {
        var us = cur === "US", nm = function(s){ return e(s.n) + (us && s.s ? ' <i>' + e(s.s) + '</i>' : '') + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b>'; };
        h += '<p class="mk-wx"><b>' + e(N.ix || "") + ' <span class="' + cl(N.chg) + '">' + sg(N.chg) + '</span></b><small>' + md(N.date) + " " + e(N.t || "") + ' 기준</small></p>';
        if ((N.top || []).length) h += '<div class="mk-w"><small>잘 나간 업종</small><p>' + N.top.slice(0, 3).map(function(s){ return '<span>' + e(s.n) + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b>' + ((s.big || []).length ? '<em>' + s.big.slice(0, 2).map(nm).join(" · ") + '</em>' : '') + '</span>'; }).join("") + '</p></div>';
        if ((N.bot || []).length) h += '<div class="mk-w"><small>부진한 업종</small><p>' + N.bot.slice(0, 3).map(function(s){ return '<span>' + e(s.n) + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b></span>'; }).join("") + '</p></div>';
        h += '<span class="mk-nt">업종 = 시가총액 큰 30종목의 오늘 하루 가운데값 · 이유를 지어내지 않고 움직인 곳만 보여요</span>';
      }
    }
    return h + '</div>';
  }

  function html(E){
    var H = head(E), top = document.querySelector("#sayhero .say-top span"), when = top ? top.textContent : "";
    var h = '<div class="mk-card mk-top' + (H.hot ? " hot" : "") + '"><span class="mk-when">' + e(when) + '</span><p class="mk-h1">' + e(H.h) + '</p>' + (H.s ? '<p class="mk-h2">' + e(H.s) + '</p>' : '') +
      '<div class="mk-ch">' + H.chips.map(function(c){ return '<span class="' + c[2] + '"><b>' + c[1] + '</b>' + c[0] + '</span>'; }).join("") + '</div>' + relay(E) + '</div>';
    h += '<div class="mk-card"><div class="mk-hh"><b>' + H.n + '곳 한 판</b><span class="mk-vs"><button type="button" class="' + (VIEW === "map" ? "on" : "") + '" data-mk24v="map">🗺 지도</button><button type="button" class="' + (VIEW === "tbl" ? "on" : "") + '" data-mk24v="tbl">📋 표</button></span></div>' +
      (VIEW === "map" ? mapHtml(E) : tblHtml(E)) + weekLine(E) +
      '<div class="mk-ft"><span class="mk-nt">칸을 누르면 그 시장 한 장 · 주식 몫은 규칙상(종가 기준)</span><button type="button" data-mk24img="1">📨 고객에게 한 장</button></div></div>';
    h += diffHtml(E) + whyHtml();
    return h;
  }
  function paint(){
    try {
      var E = E_(), main = document.getElementById("main"), sh = document.getElementById("sayhero"), box = document.getElementById("mk24");
      if (!isMkt() || !E || !E.grid || !E.grid.length || !main || !sh || sh.parentNode !== main){ if (box && box.parentNode && !isMkt()) box.style.display = "none"; return; }
      if (!box){ box = document.createElement("section"); box.id = "mk24"; box.className = "no-clp"; box.setAttribute("data-noemo", "1"); }
      box.style.display = "";
      if (box.parentNode !== main || box.nextElementSibling !== sh) main.insertBefore(box, sh);
      /* 🩹 12/31 13곳 → 시황(다른 탭) → 13곳 으로 돌아오면 맨 위 카드와 13곳 지도가 통째로 안 보이던 고장(12/24부터):
         다른 탭에 가면 이 칸이 지워지고 돌아올 때 새로 만드는데, 「글이 지난번과 같으면 안 그림」에 걸려 빈 칸으로 남았음 → 칸이 비어 있으면 같아도 그림 */
      var h = html(E); if (h !== LAST || !box.firstChild){ box.innerHTML = h; LAST = h; }
    } catch(x) { try { console.warn("mk24", x); } catch(_) {} }
  }

  /* 📄 시장 한 장 */
  function chart(g){
    var H = PB && PB.hist && PB.hist[g.key], c = H && H.c; if (!c || c.length < 60) return "";
    var W = 340, Hh = 150, n = c.length, ma = [], s = 0;
    for (var i = 0; i < n; i++){ s += c[i]; if (i >= 50) s -= c[i - 50]; ma.push(i >= 49 ? s / 50 : null); }
    var lo = Math.min.apply(null, c), hi = Math.max.apply(null, c), L = g.line, useL = L > 0 && !(g.key === "nasdaq") && L > lo * 0.8 && L < hi * 1.2 && Math.abs(c[n - 1] / (g.line / (1 + (g.share >= 100 ? -(g.ddn || 0) : (g.dist || 0)) / 100)) - 1) < 0.06;
    if (useL){ lo = Math.min(lo, L); hi = Math.max(hi, L); }
    var pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
    var X = function(i){ return (i / (n - 1) * (W - 4) + 2).toFixed(1); }, Y = function(v){ return (Hh - 4 - (v - lo) / (hi - lo) * (Hh - 8)).toFixed(1); };
    var p = c.map(function(v, i){ return (i ? "L" : "M") + X(i) + " " + Y(v); }).join(""), pm = "", st = 0;
    ma.forEach(function(v, i){ if (v == null) return; pm += (st++ ? "L" : "M") + X(i) + " " + Y(v); });
    var up = c[n - 1] >= c[0], col = up ? "#e5484d" : "#3182f6";
    return '<div class="mk-cv"><svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="최근 1년 종가"><path d="' + p + 'L' + X(n - 1) + ' ' + Hh + 'L' + X(0) + ' ' + Hh + 'Z" fill="' + col + '" opacity=".08"/>' +
      '<path d="' + pm + '" fill="none" stroke="#f2a93b" stroke-width="1.4"/><path d="' + p + '" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      (useL ? '<line x1="2" x2="' + (W - 2) + '" y1="' + Y(L) + '" y2="' + Y(L) + '" stroke="currentColor" stroke-width="1.2" stroke-dasharray="5 4"/>' : '') +
      '<circle cx="' + X(n - 1) + '" cy="' + Y(c[n - 1]) + '" r="3.5" fill="' + col + '"/></svg>' +
      '<span class="mk-cl"><i style="background:' + col + '"></i>종가 <i style="background:#f2a93b"></i>50일 평균' + (useL ? ' <i class="dash"></i>' + (g.share >= 100 ? "줄이는 선 " : "다시 사는 선 ") + n0(L) : '') + '<small>' + md(H.d && H.d[0]) + ' ~ ' + md(H.last) + '</small></span></div>';
  }
  /* 🎨 1/1 사용자 「모든 시장 · 쉽게 · 우와~~~ 소리 · 중학생도 이해하기 쉽게」 — 📄 시장 한 장(13곳 공통)을 글줄 대신 그림으로 (숫자·판정은 say.js __ezE.grid 그대로 · 새 계산 없음)
     ① 한마디 판정 + 배터리(주식 몫) ② 🏁 선까지 거리 길 ③ 1년 그림 ④ 🔦 바닥인가요? 4칸 계단 ⑤ 🎲 10번 중 몇 번(점) + 100만원 상자 ⑥ 🥊 맞대결 ⑦ 이번 주 ⑧ 센 업종·종목 */
  function w7(p){ var a = 100 + (+p || 0), t = Math.abs(a) >= 1000 ? a.toFixed(0) : a.toFixed(1); return t.replace(/\.0$/, "") + "만원"; }
  function sheetHtml(k){
    var g = G(k); if (!g) return "";
    var N = NAT[k], T = TR && TR[N], w = weekOf(k), ed = edgeOf(g), sh = g.share, full = sh != null && sh >= 100, none = sh != null && sh <= 0;
    var h = '<div class="mk-sh-h"><div><b>' + e(g.name) + '</b><small>' + (NN[N] || "") + (g.day ? " · " + e(g.day) + " 종가" : "") + '</small></div><span class="' + cl(g.chg) + '">' + sg(g.chg) + '</span><button type="button" data-mk24x="1" aria-label="닫기">✕</button></div>';
    /* ① 판정 + 배터리 */
    if (sh != null){
      var vk = full ? "ok" : none ? "rest" : "half", seg = Math.max(0, Math.min(4, Math.round(sh / 25))), bt = "";
      for (var i = 0; i < 4; i++) bt += '<i class="' + (i < seg ? "on" : "") + '"></i>';
      h += '<div class="m7-vd ' + vk + '"><div class="m7-bt" aria-hidden="true">' + bt + '</div><p><b>' + (full ? "지금은 주식을 다 담는 때예요" : none ? "지금은 쉬는 때예요" : "지금은 " + sh + "%만 담는 때예요") + '</b>' +
        '<small>' + (full ? "지수가 기준선 위에 있어요 · 규칙상 주식 100%" : none ? "지수가 기준선 아래에 있어요 · 규칙상 주식 0%(전부 현금)" : "아직 기준선 아래예요 · 규칙상 주식 " + sh + "% · 나머지는 현금") + '</small></p></div>';
    }
    /* ② 선까지 거리 */
    var up = !full && g.dist != null, dn = full && g.ddn != null && g.ddn >= 0, dv = up ? g.dist : dn ? g.ddn : null;
    if (dv != null && g.line){
      var pos = Math.max(6, Math.min(94, 94 - Math.min(dv, 20) / 20 * 84));   // 선에 가까울수록 오른쪽(깃발 쪽)
      h += '<div class="m7-rd' + (ed ? " hot" : "") + (dn ? " dn" : "") + '"><p class="t">' + (dn ? "🛡 줄이는 선까지" : "🏁 다시 사는 선까지") + (ed ? ' <em>바로 앞</em>' : '') + '</p>' +
        '<p class="big">' + (dv <= 0.05 ? (dn ? "선에 닿았어요" : "선을 넘었어요") : (dn ? '<b>' + dv.toFixed(1) + '%</b> 더 내리면 주식을 줄여요' : '<b>' + dv.toFixed(1) + '%</b> 더 오르면 ' + (g.nxt != null && g.nxt < 100 ? "더 사요" : "다시 사요"))) + '</p>' +
        '<div class="rail" aria-hidden="true"><u style="width:' + pos.toFixed(0) + '%"></u><i class="me" style="left:' + pos.toFixed(0) + '%">' + (dn ? "🏃" : "🏃") + '</i><i class="fl">' + (dn ? "🛡" : "🏁") + '</i></div>' +
        '<p class="ends"><span>지금</span><span>' + (dn ? "줄이는 선 " : "다시 사는 선 ") + '<b>' + n0(g.line) + '</b></span></p>' +
        '<p class="s">' + e(g.when || "") + (g.hold && String(g.when || "").indexOf(g.hold) < 0 ? " · " + e(g.hold) : "") + (g.mdays && g.mdays.n ? " · 요즘 속도면 약 " + g.mdays.n + "거래일" + (g.mdays.d ? "(" + md(g.mdays.d) + "쯤)" : "") : "") + (g.us ? " · S&P500·나스닥100은 한 묶음 규칙(선은 S&P500 기준)" : "") + '</p></div>';
    } else if (g.when) h += '<p class="mk-sl' + (ed ? " hot" : "") + '"><em>🔓 ' + (full ? "줄이는 때" : "다시 사는 때") + '</em>' + e(g.when) + (g.far ? '<small>' + e(g.far) + '</small>' : '') + '</p>';
    h += chart(g);
    /* ④ 바닥인가요? */
    if (g.lv != null){ var st = ""; for (var j = 0; j < 4; j++) st += '<span class="' + (j === g.lv ? "on" : j < g.lv ? "past" : "") + '"><i>' + LVI[j] + '</i>' + LVT[j] + '</span>';
      h += '<div class="m7-bx"><p class="t">🔦 바닥인가요?</p><p class="m7-st">' + st + '</p></div>'; }
    /* ⑤ 지금 같은 날에 샀다면 */
    if (g.up6 != null){ var n10 = Math.round(g.up6 / 10), dots = "", gk = g.up6 >= 60 ? "g" : g.up6 < 50 ? "b" : "";
      for (var q = 0; q < 10; q++) dots += '<i class="' + (q < n10 ? "" : "x") + '"></i>';
      h += '<div class="m7-bx"><p class="t">🎲 과거에 지금 같은 날 100만원을 넣었다면 <small>6개월 뒤</small></p><p class="m7-dt" aria-hidden="true">' + dots + '</p>' +
        '<p class="m7-dc"><b>10번 중 ' + n10 + '번</b> 이익이었어요 <em class="' + gk + '">' + (g.up6 >= 60 ? "꽤 괜찮은 자리" : g.up6 < 50 ? "반반보다 불리한 자리" : "동전 던지기와 비슷") + '</em></p>' +
        '<p class="m7-wn">' + (g.r6 != null ? '<span class="' + cl(g.r6) + '"><small>6개월 뒤 보통</small><b>' + w7(g.r6) + '</b></span>' : '') + (g.m6 != null ? '<span class="dn"><small>도중 가장 힘들 때</small><b>' + w7(g.m6) + '</b></span>' : '') +
        (g.broke != null ? '<span><small>저점을 또 깬 적</small><b>10번 중 ' + Math.round(g.broke / 10) + '번</b></span>' : '') + '</p>' +
        ((g.n6 || g.pool) ? '<p class="s">' + (g.n6 ? "지난 " + (g.yrs ? g.yrs + "년 동안 " : "") + "같은 판정이던 " + Number(g.n6).toLocaleString() + "번을 모은 숫자" : "") + (g.pool ? (g.n6 ? " · " : "") + "13곳을 합친 숫자" : "") + '</p>' : '') + '</div>'; }
    /* ⑥ 맞대결 */
    if (g.duel && g.duel.c){ var a = g.duel.c.now, b = g.duel.c.wait, aw = a.avg >= b.avg;
      h += '<div class="m7-bx"><p class="t">🥊 지금 바로 사기 vs 선 넘길 기다리기 <small>100만원 · 6개월</small></p><p class="m7-du"><span class="' + (aw ? "win" : "") + '"><small>' + (aw ? "👑 " : "") + '지금 바로 사기</small><b class="' + cl(a.avg) + '">' + w7(a.avg) + '</b><small>도중 ' + w7(a.dip) + '까지</small></span>' +
        '<span class="' + (aw ? "" : "win") + '"><small>' + (aw ? "" : "👑 ") + '기다렸다 사기</small><b class="' + cl(b.avg) + '">' + w7(b.avg) + '</b><small>도중 ' + w7(b.dip) + '까지</small></span></p></div>'; }
    if (w) h += '<p class="m7-nw' + (w.on ? " good" : "") + '"><b>' + e(w.t) + '</b>' + e(w.s) + '</p>';
    if (T){
      var us = N === "US", ld = (T.lead || []).slice(0, 3), sk = (T.stk || []).slice(0, 3);
      if (ld.length || sk.length){
        h += '<div class="mk-st"><div class="mk-hh"><b>' + (NN[N] || "") + ' 센 업종 · 센 종목</b><span>3개월 수익률</span></div>';
        if (ld.length) h += '<p>' + ld.map(function(s){ return '<span>' + (s.icon || "") + " " + e(s.name) + ' <b class="' + cl(s.m && s.m[1]) + '">' + sg(s.m && s.m[1], 0) + '</b></span>'; }).join("") + '</p>';
        if (sk.length) h += '<p>' + sk.map(function(s){ return '<span>' + e(s.n) + (us && s.s ? '<i>' + e(s.s) + '</i>' : '') + ' <b class="' + cl(s.r3) + '">' + sg(s.r3, 0) + '</b></span>'; }).join("") + '</p>';
        h += '<span class="mk-nt">나라 기준(지수별 아님) · 추세가 이어지는 곳 · 매수 추천 아님' + (none ? " · 이 시장은 규칙상 쉬는 중" : "") + '</span></div>';
      }
    }
    h += '<div class="mk-sb"><button type="button" data-ezrace="' + (k === "nasdaq" ? "nasdaq" : k) + '" data-mk24x="1">판정 자세히 (예전 13곳 한 판) ›</button><button type="button" class="pri" data-mk24x="1">닫기</button></div>' +
      '<span class="mk-nt">참고용 · 과거 비율이며 앞날 보장 아님 · 투자 판단과 책임은 본인에게</span>';
    return h;
  }
  function openSheet(inner, cls){
    closeSheet();
    SH = document.createElement("div"); SH.id = "mk24sh"; SH.className = cls || "";
    SH.innerHTML = '<div class="mk-shb" role="dialog" aria-modal="true">' + inner + '</div>';
    document.body.appendChild(SH); document.documentElement.classList.add("mk24-lock");
    requestAnimationFrame(function(){ if (SH) SH.classList.add("on"); });
  }
  function closeSheet(){ if (SH && SH.parentNode) SH.parentNode.removeChild(SH); SH = null; document.documentElement.classList.remove("mk24-lock"); }

  /* 📨 오늘 세계 시장 한 장 (그림) */
  function drawImg(name){
    var E = E_(); if (!E) return null;
    var W = 1080, Hh = 1560, c = document.createElement("canvas"); c.width = W; c.height = Hh; var x = c.getContext("2d");
    var ff = (getComputedStyle(document.body).fontFamily || "sans-serif");
    function f(w, s){ x.font = w + " " + s + "px " + ff; }
    function rr(a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function wrap(t, a, b, mw, lh, max){ var ws = String(t).split(" "), ln = "", n = 0; for (var i = 0; i < ws.length; i++){ var tt = ln ? ln + " " + ws[i] : ws[i]; if (x.measureText(tt).width > mw && ln){ x.fillText(ln, a, b); b += lh; ln = ws[i]; if (++n >= max - 1){ ln = ws.slice(i).join(" "); break; } } else ln = tt; } if (ln) x.fillText(ln, a, b, mw); return b + lh; }
    x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, W, Hh);
    var H = head(E), d = new Date(), y = 96;
    x.fillStyle = "#6b7684"; f(600, 30); x.fillText(d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + " 기준", 60, y);
    y += 70; x.fillStyle = "#191f28"; f(800, 60); x.fillText((name ? name + "님께 · " : "") + "오늘 세계 시장 한 장", 60, y, W - 120);
    y += 64; f(700, 36); x.fillStyle = "#333d4b"; y = wrap(H.h, 60, y, W - 120, 48, 2);
    f(500, 28); x.fillStyle = "#6b7684"; x.fillText(H.chips.map(function(c){ return c[0] + " " + c[1]; }).join("  ·  "), 60, y + 4); y += 44;
    var gx = 60, gw = W - 120, gap = 16, cols = 3, tw = (gw - gap * (cols - 1)) / cols, th = 190, col = 0;
    function tile(g, a, b, w, h){
      var ch = g.chg, al = ch == null || Math.abs(ch) < 0.05 ? 0 : 0.14 + Math.min(3, Math.abs(ch)) / 3 * 0.5;
      rr(a, b, w, h, 22); x.fillStyle = "#fff"; x.fill(); if (al){ x.fillStyle = "rgba(" + (ch > 0 ? "229,72,77," : "49,130,246,") + al.toFixed(2) + ")"; x.fill(); }
      if (edgeOf(g)){ x.save(); x.setLineDash([12, 8]); x.lineWidth = 4; x.strokeStyle = "#191f28"; rr(a + 2, b + 2, w - 4, h - 4, 20); x.stroke(); x.restore(); }
      x.fillStyle = "#191f28"; f(700, 32); x.fillText(g.name, a + 22, b + 50, w - 44);
      f(800, 56); x.fillStyle = ch > 0.049 ? "#d92c33" : ch < -0.049 ? "#1b64da" : "#333d4b"; x.fillText(sg(ch).replace("−", "-"), a + 22, b + 114, w - 44);
      f(500, 25); x.fillStyle = "#4e5968"; x.fillText("주식 몫 " + (g.share == null ? "–" : g.share + "%") + (g.day ? "  ·  " + g.day + " 종가" : ""), a + 22, b + 152, w - 44);
      rr(a + 20, b + h - 22, w - 40, 8, 4); x.fillStyle = "rgba(0,0,0,.12)"; x.fill();
      if (g.share > 0){ rr(a + 20, b + h - 22, (w - 40) * Math.min(100, g.share) / 100, 8, 4); x.fillStyle = "#191f28"; x.fill(); }
    }
    var bw = (gw - gap) / 2; ["kospi", "kosdaq"].forEach(function(k, i){ var g = G(k); if (g) tile(g, gx + i * (bw + gap), y, bw, th); }); y += th + gap;
    MAPORD.slice(2).forEach(function(k){ var g = G(k); if (!g) return; tile(g, gx + col * (tw + gap), y, tw, th); if (++col >= cols){ col = 0; y += th + gap; } });
    if (col) y += th + gap;
    y += 22; f(500, 26); x.fillStyle = "#6b7684";
    x.fillText("색 = 오늘 오름(빨강)·내림(파랑)  ·  아래 막대 = 규칙상 주식 몫  ·  점선 = 규칙 선에 걸친 시장", 60, y, W - 120); y += 44;
    if (H.s){ f(600, 30); x.fillStyle = "#333d4b"; y = wrap("👉 " + H.s, 60, y + 6, W - 120, 42, 2); }
    f(500, 22); x.fillStyle = "#8b95a1"; x.fillText("참고용 자료이며 투자 권유가 아닙니다. 투자 판단과 책임은 본인에게 있습니다. 주식 몫은 종가 기준 규칙이며 앞날을 보장하지 않습니다.", 60, Hh - 44, W - 120);
    return c;
  }
  function imgSheet(){
    var nm = ""; try { nm = localStorage.getItem("mk24_cust") || ""; } catch(_) {}
    openSheet('<div class="mk-sh-h"><div><b>📨 오늘 세계 시장 한 장</b><small>앱 이름 없이 · 그림으로 저장·공유</small></div><button type="button" data-mk24x="1" aria-label="닫기">✕</button></div>' +
      '<label class="mk-in">고객 이름 (비워 둬도 돼요)<input id="mk24nm" type="text" maxlength="12" placeholder="예: 김○○" value="' + e(nm) + '"></label>' +
      '<div id="mk24pv" class="mk-pv"></div><div class="mk-sb"><button type="button" data-mk24mk="1">다시 만들기</button><button type="button" class="pri" data-mk24sv="1">저장·공유</button></div>' +
      '<span class="mk-nt">고객에게 보내기 전에 회사 심의·준법 기준을 확인하세요 · 주식 몫은 이 앱의 규칙 표시예요</span>', "img");
    mkImg();
  }
  var CV = null;
  function mkImg(){ var i = document.getElementById("mk24nm"), nm = i ? i.value.trim() : ""; try { localStorage.setItem("mk24_cust", nm); } catch(_) {}
    CV = drawImg(nm); var pv = document.getElementById("mk24pv"); if (pv && CV){ pv.innerHTML = ""; var im = new Image(); im.alt = "오늘 세계 시장 한 장"; im.src = CV.toDataURL("image/png"); pv.appendChild(im); } }
  function saveImg(){
    if (!CV) return;
    var done = function(b){
      var fn = "세계시장_" + new Date().toISOString().slice(0, 10) + ".png";
      try { var fl = new File([b], fn, {type: "image/png"}); if (navigator.canShare && navigator.canShare({files: [fl]})){ navigator.share({files: [fl]}).catch(function(){}); return; } } catch(x) {}
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    };
    try { CV.toBlob(function(b){ if (b) done(b); }, "image/png"); } catch(x) {}
  }

  document.addEventListener("click", function(ev){
    var t = ev.target; if (!t || !t.closest) return;
    var b;
    if (SH && t === SH){ closeSheet(); return; }
    if ((b = t.closest("[data-mk24x]"))){ var keep = b.hasAttribute("data-ezrace"); closeSheet(); if (!keep) ev.stopPropagation(); return; }
    if ((b = t.closest("[data-mk24mk]"))){ ev.stopPropagation(); mkImg(); return; }
    if ((b = t.closest("[data-mk24sv]"))){ ev.stopPropagation(); saveImg(); return; }
    if ((b = t.closest("[data-mk24v]"))){ ev.stopPropagation(); VIEW = b.getAttribute("data-mk24v"); try { localStorage.setItem("mk24_view", VIEW); } catch(_) {} paint(); return; }
    if ((b = t.closest("[data-mk24s]"))){ ev.stopPropagation(); SORT = +b.getAttribute("data-mk24s") || 0; try { localStorage.setItem("mk24_sort", String(SORT)); } catch(_) {} paint(); return; }
    if ((b = t.closest("[data-mk24w]"))){ ev.stopPropagation(); WHY = b.getAttribute("data-mk24w"); paint(); return; }
    if ((b = t.closest("[data-mk24img]"))){ ev.stopPropagation(); imgSheet(); return; }
    if ((b = t.closest("[data-mk24]"))){ ev.stopPropagation(); var h = sheetHtml(b.getAttribute("data-mk24")); if (h) openSheet(h); return; }
  }, true);
  document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && SH) closeSheet(); });
  window.addEventListener("hashchange", function(){ closeSheet(); });

  var st = document.createElement("style");
  st.textContent =
    "#mk24{order:-1;display:flex;flex-direction:column;gap:12px;margin:0 0 12px}" +
    ".mk-card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:14px 15px 12px;min-width:0}" +
    ".mk-top.hot{border-color:#f08c2e;box-shadow:0 0 0 2px rgba(240,140,46,.16)}" +
    ".mk-when{display:block;font-size:12.5px;color:var(--sub);margin-bottom:4px}" +
    ".mk-h1{margin:0;font-size:20px;font-weight:900;line-height:1.38;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}.mk-h2{margin:5px 0 0;font-size:14px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".mk-ch{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0 10px}.mk-ch span{background:var(--panel2);border-radius:12px;padding:7px 4px 6px;text-align:center;font-size:11.5px;color:var(--sub);line-height:1.3;white-space:nowrap}.mk-ch b{display:block;font-size:19px;font-weight:900;color:var(--text)}.mk-ch .up b{color:#e5484d}.mk-ch .dn b{color:#3182f6}.mk-ch .hot{background:rgba(240,140,46,.16)}.mk-ch .hot b{color:#c2620a}" +
    ".mk-rl{display:flex;align-items:stretch;gap:2px;border-top:1px solid var(--line);padding-top:10px}.mk-rs{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:1px;padding:5px 4px;border-radius:10px;text-align:center}.mk-rs.on{background:rgba(34,160,90,.12)}" +
    ".mk-rs em{font-style:normal;font-size:12px;font-weight:800;white-space:nowrap}.mk-rs small{font-size:11px;color:var(--sub);white-space:nowrap}.mk-rs.on small{color:#178a4c;font-weight:800}.mk-rs small u{display:inline-block;width:6px;height:6px;border-radius:50%;background:#22a05a;margin-right:3px;vertical-align:1px;animation:mk24p 1.6s infinite}" +
    ".mk-rs b{font-size:13px;font-weight:900;white-space:nowrap;line-height:1.35}.mk-rs b i{font-style:normal;font-weight:600;font-size:10.5px;color:var(--sub)}.mk-ra{flex:0 0 auto;align-self:center;font-style:normal;color:var(--sub);font-size:13px}" +
    "#mk24 .up,#mk24sh .up{color:#e5484d}#mk24 .dn,#mk24sh .dn{color:#3182f6}" +
    ".mk-hh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}.mk-hh>b{font-size:17px;font-weight:900}.mk-hh>span{font-size:12.5px;color:var(--sub)}" +
    ".mk-vs{display:inline-flex;background:var(--panel2);border-radius:999px;padding:3px}.mk-vs button{font:inherit;font-size:13px;font-weight:800;border:0;background:none;color:var(--sub);padding:6px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-vs button.on{background:var(--panel);color:var(--text);box-shadow:0 1px 3px rgba(0,0,0,.14)}" +
    ".mk-map{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.mk-t{position:relative;font:inherit;color:var(--text);border:0;border-radius:14px;padding:9px 9px 13px;text-align:left;cursor:pointer;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden;min-height:78px;grid-column:span 2}.mk-t.big{grid-column:span 3;min-height:92px;padding:11px 12px 14px}" +
    ".mk-tn{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-t b{font-size:19px;font-weight:900;letter-spacing:-.02em;white-space:nowrap}.mk-t.big .mk-tn{font-size:14.5px}.mk-t.big b{font-size:27px}" +
    ".mk-t small{font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-t.big small{font-size:12px}.mk-t small em{font-style:normal;font-weight:800;color:var(--text)}" +
    ".mk-t u{position:absolute;left:8px;right:8px;bottom:5px;height:4px;border-radius:3px;background:rgba(127,127,127,.22);text-decoration:none}.mk-t u i{display:block;height:100%;border-radius:3px;background:var(--text)}" +
    ".mk-t.edge{outline:2px dashed var(--text);outline-offset:-2px;animation:mk24e 1.8s ease-in-out infinite}" +
    ".mk-lg{grid-column:span 2;font-size:11px;line-height:1.3;color:var(--sub);padding:2px 2px 0 8px;align-self:center;display:flex;flex-direction:column;gap:6px}.mk-lg span{white-space:nowrap}.mk-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:3px;vertical-align:-1px}.mk-lg .a{background:rgba(229,72,77,.6)}.mk-lg .b{background:rgba(49,130,246,.6);margin-left:5px}.mk-lg .c{height:4px;width:14px;background:var(--text);vertical-align:2px}.mk-lg .d{background:none;outline:1.5px dashed var(--text);outline-offset:-1.5px}" +
    "@keyframes mk24e{0%,100%{outline-color:var(--text)}50%{outline-color:rgba(127,127,127,.25)}}@keyframes mk24p{0%,100%{opacity:1}50%{opacity:.3}}@media (prefers-reduced-motion:reduce){.mk-t.edge,.mk-rs small u{animation:none}}" +
    ".mk-ss{display:flex;gap:6px;overflow-x:auto;margin:0 -2px 6px;padding:0 2px 2px;scrollbar-width:none}.mk-ss::-webkit-scrollbar{display:none}.mk-ss button{flex:0 0 auto;font:inherit;font-size:13px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--sub);padding:6px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-ss button.on{background:var(--text);color:var(--panel);border-color:var(--text)}" +
    ".mk-r{display:grid;grid-template-columns:minmax(0,1.5fr) 62px 62px 62px;align-items:center;gap:6px;width:100%;font:inherit;color:var(--text);background:none;border:0;border-top:1px solid var(--line);padding:9px 2px;text-align:right;cursor:pointer}.mk-rh{font-size:11.5px;color:var(--sub);border-top:0;padding:2px;cursor:default}.mk-rh span:first-child,.mk-n{text-align:left}" +
    ".mk-n{min-width:0}.mk-n b{display:block;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-n small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap}.mk-c{font-size:14.5px;font-weight:900;white-space:nowrap}.mk-c i{display:block;font-style:normal;font-size:10.5px;font-weight:500;color:var(--sub)}" +
    ".mk-s b{display:block;font-size:14px;font-weight:900}.mk-s u{display:block;height:4px;border-radius:3px;background:rgba(127,127,127,.2);margin-top:3px;text-decoration:none}.mk-s u i{display:block;height:100%;border-radius:3px;background:var(--acc,#3182f6)}.mk-d{font-size:13.5px;font-weight:800;white-space:nowrap}.mk-r.edge .mk-d{color:#c2620a}" +
    ".mk-wk{margin:10px 0 0;padding:8px 11px;border-radius:12px;background:var(--panel2);font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}.mk-wk.on{color:var(--text)}.mk-wk b{display:block;color:#178a4c;font-size:13.5px}.mk-wk small{display:block;font-size:11px;color:var(--sub);margin-top:2px}" +
    ".mk-ft{display:flex;align-items:center;gap:10px;margin-top:10px}.mk-ft .mk-nt{flex:1;margin:0}.mk-ft button{flex:0 0 auto;font:inherit;font-size:13.5px;font-weight:800;border:0;border-radius:12px;background:var(--acc,#3182f6);color:#fff;padding:10px 13px;cursor:pointer;white-space:nowrap}" +
    ".mk-nt{display:block;font-size:11.5px;line-height:1.5;color:var(--sub);margin-top:8px;word-break:keep-all}" +
    ".mk-df{display:flex;align-items:baseline;gap:8px;border-top:1px solid var(--line);padding:8px 0;font-size:14px;line-height:1.45}.mk-df:first-of-type{border-top:0;padding-top:0}.mk-df em{font-style:normal;font-size:12px;font-weight:900;flex:0 0 auto;min-width:30px}.mk-df b{font-weight:800}.mk-df>span{flex:1;min-width:0;word-break:keep-all}.mk-df small{color:var(--sub);font-size:11.5px;flex:0 0 auto}" +
    ".mk-wt{display:flex;gap:5px;overflow-x:auto;margin:0;padding:0 0 2px;scrollbar-width:none}.mk-wt::-webkit-scrollbar{display:none}.mk-wt button{flex:1 1 0;min-width:0;font:inherit;font-size:12.5px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--sub);padding:8px 0;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-wt button.on{background:var(--text);color:var(--panel);border-color:var(--text)}" +
    ".mk-wx{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:12px 0 2px}.mk-wx b{font-size:16px;font-weight:900}.mk-wx small{font-size:11.5px;color:var(--sub)}" +
    ".mk-w{display:flex;gap:10px;border-top:1px solid var(--line);padding:9px 0}.mk-w>small{flex:0 0 62px;font-size:12.5px;color:var(--sub);line-height:1.5}.mk-w p{flex:1;min-width:0;margin:0;display:flex;flex-direction:column;gap:5px}.mk-w p span{font-size:14.5px;font-weight:800;line-height:1.4;word-break:keep-all}.mk-w p em{display:block;font-style:normal;font-weight:500;font-size:12.5px;color:var(--sub)}.mk-w p em b{font-weight:800}.mk-w i,.mk-st i{font-style:normal;font-size:11px;color:var(--sub);font-weight:600;margin-left:2px}" +
    "html[data-ez=easy][data-hp=mkt] #mk24 .mk-why.kr{border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom:0;padding-bottom:4px}" +
    "html.mk24-lock{overflow:hidden}#mk24sh{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0);display:flex;align-items:flex-end;justify-content:center;transition:background .2s}#mk24sh.on{background:rgba(0,0,0,.45)}" +
    ".mk-shb{width:100%;max-width:520px;max-height:88vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--panel);color:var(--text);border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .24s cubic-bezier(.2,.8,.2,1);box-sizing:border-box}#mk24sh.on .mk-shb{transform:none}" +
    ".mk-sh-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mk-sh-h>div{flex:1;min-width:0}.mk-sh-h b{display:block;font-size:21px;font-weight:900}.mk-sh-h small{font-size:12.5px;color:var(--sub)}.mk-sh-h>span{font-size:22px;font-weight:900;white-space:nowrap}.mk-sh-h button{flex:0 0 auto;width:40px;height:40px;border-radius:50%;border:0;background:var(--panel2);color:var(--text);font-size:16px;cursor:pointer}" +
    ".mk-sq{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}.mk-sq span{background:var(--panel2);border-radius:12px;padding:8px 6px;text-align:center;min-width:0}.mk-sq small{display:block;font-size:11px;color:var(--sub);white-space:nowrap}.mk-sq b{display:block;font-size:15.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".mk-cv{border:1px solid var(--line);border-radius:14px;padding:8px 8px 6px;margin-bottom:10px}.mk-cv svg{display:block;width:100%;height:auto;color:var(--text)}.mk-cl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:11.5px;color:var(--sub);margin-top:4px}.mk-cl i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:3px;vertical-align:3px}.mk-cl i.dash{background:none;border-top:2px dashed var(--text);height:0}.mk-cl small{margin-left:auto;font-size:11px}" +
    ".mk-sl{margin:0;border-top:1px solid var(--line);padding:10px 0;font-size:14.5px;line-height:1.5;word-break:keep-all}.mk-sl em{display:block;font-style:normal;font-size:12px;font-weight:800;color:var(--sub);margin-bottom:1px}.mk-sl small{display:block;font-size:12.5px;color:var(--sub);margin-top:2px}.mk-sl.hot em{color:#c2620a}.mk-sl.good em{color:#178a4c}" +
    ".mk-st{border-top:1px solid var(--line);padding-top:10px}.mk-st .mk-hh{margin-bottom:6px}.mk-st .mk-hh>b{font-size:14.5px}.mk-st p{margin:0 0 6px;display:flex;flex-wrap:wrap;gap:6px}.mk-st p span{background:var(--panel2);border-radius:10px;padding:5px 9px;font-size:13px;font-weight:700;white-space:nowrap}" +
    ".m7-vd{display:flex;align-items:center;gap:13px;border-radius:16px;padding:13px 14px;margin-bottom:10px}.m7-vd p{margin:0;min-width:0}.m7-vd b{display:block;font-size:18px;font-weight:900;line-height:1.3;word-break:keep-all}.m7-vd small{display:block;font-size:13px;color:var(--sub);font-weight:700;line-height:1.4;margin-top:2px;word-break:keep-all}" +
    ".m7-vd.ok{background:rgba(47,158,68,.14)}.m7-vd.ok b{color:color-mix(in srgb,#2f9e44 78%,var(--text))}.m7-vd.half{background:rgba(245,159,0,.15)}.m7-vd.half b{color:color-mix(in srgb,#e8890c 62%,var(--text))}.m7-vd.rest{background:rgba(57,135,229,.13)}.m7-vd.rest b{color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}" +
    ".m7-bt{flex:none;display:flex;flex-direction:column-reverse;gap:3px;width:30px;padding:4px;border-radius:8px;box-shadow:inset 0 0 0 2.5px color-mix(in srgb,var(--sub) 70%,transparent);position:relative}.m7-bt::before{content:\"\";position:absolute;top:-5px;left:9px;width:12px;height:4px;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--sub) 70%,transparent)}.m7-bt i{display:block;height:8px;border-radius:2px;background:color-mix(in srgb,var(--sub) 18%,transparent)}.m7-vd.ok .m7-bt i.on{background:#2f9e44}.m7-vd.half .m7-bt i.on{background:#f0a020}" +
    ".m7-rd,.m7-bx{background:var(--panel2);border-radius:16px;padding:12px 14px;margin-bottom:10px}.m7-rd p,.m7-bx p{margin:0}.m7-rd .t,.m7-bx .t{font-size:13px;font-weight:900;color:var(--sub);word-break:keep-all}.m7-bx .t small{font-weight:700;margin-left:4px;font-size:13px}.m7-rd .t em{font-style:normal;color:#fff;background:#e8590c;border-radius:6px;padding:1px 7px;margin-left:4px;font-size:13px}" +
    ".m7-rd .big{font-size:16px;font-weight:800;margin-top:3px;word-break:keep-all;line-height:1.4}.m7-rd .big b{font-size:24px;font-weight:900;color:var(--up,#e03131);letter-spacing:-.02em}.m7-rd.dn .big b{color:var(--down,#1971c2)}.m7-rd.hot{box-shadow:inset 0 0 0 2px #e8590c}" +
    ".m7-rd .rail{position:relative;height:12px;border-radius:999px;background:color-mix(in srgb,var(--sub) 20%,transparent);margin:26px 14px 6px 6px}.m7-rd .rail u{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,color-mix(in srgb,var(--up,#e03131) 35%,transparent),var(--up,#e03131));text-decoration:none}.m7-rd.dn .rail u{background:linear-gradient(90deg,color-mix(in srgb,var(--down,#1971c2) 35%,transparent),var(--down,#1971c2))}" +
    ".m7-rd .rail i{position:absolute;font-style:normal;font-size:20px;line-height:1;top:-23px}.m7-rd .rail i.me{transform:translateX(-50%) scaleX(-1)}.m7-rd .rail i.fl{right:-14px;top:-20px;font-size:22px}" +
    ".m7-rd .ends{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;color:var(--sub)}.m7-rd .ends b{color:var(--text);font-weight:900}.m7-rd .s,.m7-bx .s{font-size:13px;color:var(--sub);line-height:1.5;margin-top:6px;word-break:keep-all}" +
    ".m7-st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:8px!important}.m7-st span{border-radius:11px;padding:7px 2px;text-align:center;font-size:13px;font-weight:800;color:var(--sub);background:var(--panel);line-height:1.3;word-break:keep-all;opacity:.55}.m7-st span i{display:block;font-style:normal;font-size:17px;margin-bottom:2px}.m7-st span.on{opacity:1;color:var(--text);box-shadow:inset 0 0 0 2px var(--text);font-weight:900}.m7-st span.past{opacity:.8}" +
    ".m7-dt{display:flex;gap:6px;margin-top:9px!important}.m7-dt i{flex:1 1 0;max-width:24px;aspect-ratio:1;border-radius:50%;background:var(--up,#e03131)}.m7-dt i.x{background:none;box-shadow:inset 0 0 0 2.5px color-mix(in srgb,var(--sub) 50%,transparent)}.m7-dc{font-size:14px;color:var(--sub);font-weight:700;margin-top:7px!important;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.m7-dc b{font-size:18px;font-weight:900;color:var(--text)}.m7-dc em{font-style:normal;font-size:13px;font-weight:800;border-radius:999px;padding:3px 10px;background:var(--panel)}.m7-dc em.g{background:rgba(47,158,68,.15);color:color-mix(in srgb,#2f9e44 78%,var(--text))}.m7-dc em.b{background:rgba(57,135,229,.14);color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}" +
    ".m7-wn,.m7-du{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px;margin-top:9px!important}.m7-wn span,.m7-du span{background:var(--panel);border-radius:12px;padding:8px 5px;text-align:center;min-width:0}.m7-wn small,.m7-du small{display:block;font-size:13px;font-weight:700;color:var(--sub);line-height:1.3;word-break:keep-all}.m7-wn b,.m7-du b{display:block;font-size:17px;font-weight:900;white-space:nowrap;letter-spacing:-.02em;margin:2px 0}.m7-wn .up b,.m7-du b.up{color:var(--up,#e03131)}.m7-wn .dn b,.m7-du b.dn{color:var(--down,#1971c2)}.m7-du span.win{box-shadow:inset 0 0 0 2px #f0a020}" +
    ".m7-nw{margin:0 0 10px;font-size:13.5px;line-height:1.5;color:var(--sub);font-weight:700;border-left:3px solid var(--line);padding:2px 0 2px 10px;word-break:keep-all}.m7-nw b{display:block;color:var(--text);font-weight:900;font-size:14.5px}.m7-nw.good{border-left-color:#2f9e44}.mk-shb .mk-cv{margin-bottom:10px}.mk-shb .mk-st{display:block;gap:0;font-size:inherit;color:inherit;margin-bottom:0}" +
    ".mk-sb{display:flex;gap:8px;margin-top:12px}.mk-sb button{flex:1;font:inherit;font-size:14px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:13px;padding:12px 8px;cursor:pointer;min-height:46px}.mk-sb button.pri{background:var(--text);color:var(--panel);border-color:var(--text);flex:0 0 34%}" +
    ".mk-in{display:block;font-size:12.5px;color:var(--sub);margin-bottom:10px}.mk-in input{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-size:16px;color:var(--text);background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.mk-pv img{display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}" +
    /* 시장 칸에서 겹치는 예전 칸 숨김: 시각 줄·코스피/코스닥 두 칸·나머지 11곳 (지도가 대신) · 🇰🇷 가 아닐 땐 한국 「왜 올랐나」도 */
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-top,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ts,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ixt,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ix{display:none!important}" +
    "html[data-ez=easy][data-hp=mkt][data-mkwhy]:not([data-mkwhy=KR]) #main #sayhero>.say-why{display:none!important}" +
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-why{border-top-left-radius:0;border-top-right-radius:0;border-top:0;margin-top:-12px}" +
    /* 순서: (한국 왜 올랐나) → 📒 규칙 통장 → 예전 13곳 한 판·경주(접힘)는 맨 끝 */
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezk{order:4!important}html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-old{order:9!important}html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-fold,html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-oldb{order:10!important}" +
    "html:not([data-hp=mkt]) #mk24,html:not([data-ez=easy]) #mk24{display:none!important}";
  document.head.appendChild(st);

  /* ⚡ 12/31 「화면이 0.12초 조용해지면 그림」이라 오늘 화면을 다시 그리는 동안(1초쯤 계속 바뀜) 내내 밀려 맨 위 카드가 1.2초 뒤에야 나왔음 → 밀려도 0.16초 안에는 한 번 그림 */
  var T = 0, T1 = 0; function run(){ clearTimeout(T); clearTimeout(T1); T = T1 = 0; paint(); }
  function soon(){ clearTimeout(T); T = setTimeout(run, 120); if (!T1) T1 = setTimeout(run, 160); }
  try { new MutationObserver(soon).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  try { new MutationObserver(soon).observe(document.documentElement, {attributes: true, attributeFilter: ["data-hp", "data-ez"]}); } catch(x) {}
  setInterval(paint, 30000); setInterval(load, 600000);
  load(); setTimeout(paint, 400);
  window.__mk24 = {paint: paint, sheet: function(k){ var h = sheetHtml(k); if (h) openSheet(h); }, img: imgSheet};
})();
;
__bk(110);
/* ======== stab.js ======== */
/* 🛡 11/18 안정도 (사용자 「어플 안정도를 좀 높여 포괄적으로」) — 묶음 맨 끝에서 읽힘
   ① 화면 그리기 보호: go()(탭 열기)가 그리다 오류를 내면 전엔 화면이 반쯤 그려진 채 멈추거나 비었음
      → 오류를 수집(early.js chErr)하고, 맨 위에 「⚠ 이 화면 일부를 못 그렸어요 · 다시 그리기」 띠. 이미 그려진 것은 그대로 둠.
   ② 끝없는 「불러오는 중…」 막기: 화면에 보이는 「불러오는 중」이 30초 넘게 그대로면 「⏳ 오래 걸려요 · 다시 시도」 단추로 바꿈
      (자료가 안 오거나 그리기가 중간에 멈춘 경우 — 전엔 하염없이 돌았음).
   ③ 화면 지킴이 반복 오류 막기: 모든 보정 스크립트는 그대로 */
(function(){
  if (typeof window.go !== "function" || window.go.__stab) return;
  var G = window.go;
  function bar(msg){
    var m = document.getElementById("main"); if (!m) return;
    var old = document.getElementById("stabbar"); if (old) old.remove();
    var b = document.createElement("div"); b.id = "stabbar";
    b.style.cssText = "margin:8px 12px;padding:10px 12px;border-radius:12px;background:rgba(255,170,0,.14);border:1px solid rgba(255,170,0,.45);font-size:13px;line-height:1.45";
    b.innerHTML = "⚠ " + msg + ' <button type="button" class="btn" style="margin-left:6px">다시 그리기</button>';
    b.querySelector("button").onclick = function(){ b.remove(); try { if (window.getJSONdrop) getJSONdrop(); G(window.curKey ? curKey() : window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
    m.insertBefore(b, m.firstChild);
  }
  var guarded = function(key, id){
    try { return G.apply(this, arguments); }
    catch(e){
      if (window.chErr) chErr("render", (e && e.message) || e, (e && e.stack && (/([^\/\s(]+\.js)/.exec(e.stack) || [])[1]) || "", " · " + key);
      try { bar("이 화면 일부를 못 그렸어요"); } catch(z) {}
    }
  };
  guarded.__stab = 1;
  try { window.go = guarded; go = guarded; } catch(e) {}

  // ② 「불러오는 중」 지킴이
  var seen = typeof WeakMap === "function" ? new WeakMap() : null;
  if (!seen) return;
  setInterval(function(){
    if (document.hidden) return;
    var L = document.querySelectorAll("#main .loading, #main .ez-skel, #main .wow-sk, #main .ez-ph"), now = Date.now();   // 🛡 11/18 16시: 회색 뼈대·「불러오는 중」 글자도
    for (var i = 0; i < L.length; i++){
      var el = L[i]; if (!el.offsetParent || el.__stabDone) continue;
      var t = seen.get(el); if (!t){ seen.set(el, now); continue; }
      if (now - t < 25000) continue;
      el.__stabDone = 1;
      if (window.chErr) chErr("stuck", "30초 넘게 불러오는 중", "", " · " + (window.cur || "") + " · " + String(el.textContent || "").slice(0, 20));
      el.innerHTML = '⏳ 오래 걸려요 (인터넷이 느리거나 자료가 아직 없어요) <button type="button" class="btn" style="margin-left:6px">다시 시도</button>';
      el.querySelector("button").onclick = function(){ try { if (window.getJSONdrop) getJSONdrop(); G(window.curKey ? curKey() : window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
    }
  }, 3000);
})();
;
__bk(111);
/* ======== tm.js ======== */
/* CH Investing — 📼 타임머신 · 🛡 지킨 돈·놓친 돈 저울 · 🎯 확률 성적표 (12/11 냉정 분석 10차 A2·A4·A5 — 사용자 「A 1,2,4,5 진행」)
   새 판정·새 예측 없음 — 이미 쌓인 기록만 다시 보여 줌:
     · 값 = archive/x/pb_today.json hist 의 날짜 달린 실제 종가(hold_prob_log 의 px 는 장중 값·대신 쓰는 시세가 섞여 안 씀)
     · 그날 앱이 말한 주식 몫 = 서버 hold_prob_log.json(11/20~ · 13곳) + say_log.json(코스피·코스닥·미국) + archive/x/pb_today.json shares_log(12/4~ · 정본 say.json 13곳)  ← 뒤의 것이 우선
     · 🎯 확률 성적표 = scores.json 시황리포트 예고(확률대별 실제) + archive/x/prob_hist.json(오를 확률 내일·일주일)
   계산: 그날 종가의 몫을 다음 기록일 등락에 곱함(현금 이자·비용 뺀 단순 셈) · 100만원/1억은 보기 쉽게 바꾼 것
   화면: go("tm") → hubView/hubInit (tax.js 와 같은 방식) · 🔬 연구실 · 🔎 메뉴 찾기 · 🏠 📒 규칙 통장 안 줄
   첫 화면에 새 칸을 넣지 않음(🧱 첫 화면 4칸 약속) */
(function(){
  var RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nasdaq: "나스닥100", nikkei: "닛케이225", shanghai: "상해종합", shenzhen: "심천성분", hsi: "항셍", hscei: "항셍 H주", star50: "과창판50", chinext: "창업판", hstech: "항셍테크", sox: "미국 반도체"};
  var ORD = ["kospi", "kosdaq", "sp500", "nasdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"];
  var D = null, TAB = "tm", SEL = 0, BUSY = false;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u, ttl){ if (!window.getJSON) return Promise.resolve(null); return getJSON(u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 600000)), {ttl: ttl || 600000}).catch(function(){ return null; }); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function cl(v){ return v > 0.05 ? "up" : v < -0.05 ? "dn" : ""; }
  function won(v){ var a = Math.round(Math.abs(v)); return (v < 0 && a ? "−" : v > 0 && a ? "+" : "") + a.toLocaleString("en-US") + "만원"; }

  /* ── 자료 모으기 ── */
  function build(H, SL, PB, SC, PH, MP, SAY){
    var days = {}, k, hist = PB && PB.hist || {};
    /* 값 = archive/x/pb_today.json hist 의 날짜 달린 실제 종가(최근 40일) — 그날 종가가 없으면(휴장) 그 전 마지막 종가 */
    function pxAt(k, d){ var h = hist[k]; if (!h || !h.d || !h.c) return null; var off = h.c.length - h.d.length, v = null;
      for (var i = 0; i < h.d.length; i++){ if (h.d[i] > d) break; v = h.c[off + i]; } return v > 0 ? v : null; }
    function put(d, k, s){ if (s == null || !NM[k]) return; var px = pxAt(k, d); if (!px) return; (days[d] = days[d] || {})[k] = {s: s, px: px}; }
    (H || []).forEach(function(x){ if (x && x.d) put(x.d, x.k, x.stock); });
    (SL || []).forEach(function(x){ if (!x || !x.date || !x.share) return; var sh = x.share;
      put(x.date, "kospi", sh.kospi); put(x.date, "kosdaq", sh.kosdaq); put(x.date, "sp500", sh.us); put(x.date, "nasdaq", sh.us);
      if (days[x.date]) days[x.date]._word = x.word; });
    var sl = PB && PB.shares_log || {};
    for (var dt in sl) for (k in sl[dt]) put(dt, k, sl[dt][k]);
    if (SAY && SAY.asof && SAY.shares){ for (k in SAY.shares) put(SAY.asof, k, SAY.shares[k]); if (days[SAY.asof]) days[SAY.asof]._word = SAY.word; }
    var dates = Object.keys(days).sort();
    var kick = {}; (MP && MP.kicks || []).forEach(function(x){ if (x && x.date && x.title) kick[x.date] = x; });
    return {days: days, dates: dates, kick: kick, sc: SC, ph: PH};
  }
  /* i번째 기록일부터 끝까지: 규칙(그날 몫 → 다음 기록일 등락) vs 그냥 보유 · 막은 하락/놓친 상승(%p) */
  function walk(k, i){
    var A = D.dates, rule = 1, hold = 1, saved = 0, missed = 0, n = 0, p0 = null, s0 = null, last = null, prev = null;
    for (var j = i; j < A.length; j++){
      var c = D.days[A[j]][k]; if (!c || c.s == null) continue;
      if (prev){ var r = c.px / prev.px - 1, w = Math.max(0, Math.min(1, prev.s / 100));
        rule *= 1 + w * r; hold *= 1 + r; n++;
        if (r < 0) saved += (1 - w) * -r * 100; else missed += (1 - w) * r * 100; }
      else { p0 = c.px; s0 = c.s; }
      prev = c; last = A[j];
    }
    if (!n) return null;
    return {k: k, s0: s0, p0: p0, px: prev.px, last: last, n: n, rule: (rule - 1) * 100, hold: (hold - 1) * 100, saved: saved, missed: missed};
  }
  function verdict(w){
    var r = w.hold;
    if (Math.abs(r) < 1) return {t: "≈ 비슷", c: ""};
    if (w.s0 <= 0) return r < 0 ? {t: "✓ 피했음", c: "ok"} : {t: "✗ 놓쳤음", c: "no"};
    if (w.s0 >= 100) return r > 0 ? {t: "✓ 탔음", c: "ok"} : {t: "✗ 맞았음", c: "no"};
    return {t: w.s0 + "% 담음", c: "half"};
  }

  /* ── 📼 타임머신 ── */
  function tmHtml(){
    var A = D.dates, mx = A.length - 2; if (mx < 0) return '<span class="tm-n">기록이 이틀 이상 쌓이면 보여요</span>';
    if (SEL > mx) SEL = mx; if (SEL < 0) SEL = 0;
    var d = A[SEL], day = D.days[d], rows = [], ok = 0, no = 0, etc = 0, sr = 0, sh = 0, m = 0;
    ORD.forEach(function(k){ var w = walk(k, SEL); if (!w) return; var v = verdict(w); w.v = v; rows.push(w);
      if (v.c === "ok") ok++; else if (v.c === "no") no++; else etc++; sr += w.rule; sh += w.hold; m++; });
    var kk = D.kick[d], h = "";
    h += '<div class="tm-sl"><button type="button" data-tmstep="-1" aria-label="하루 앞으로"' + (SEL <= 0 ? " disabled" : "") + '>◀</button>' +
      '<div class="tm-sd"><b>' + e(md(d)) + '</b><small>그날 앱이 한 말' + (day._word ? " · 「" + e(day._word) + "」" : "") + '</small></div>' +
      '<button type="button" data-tmstep="1" aria-label="하루 뒤로"' + (SEL >= mx ? " disabled" : "") + '>▶</button></div>' +
      '<input type="range" class="tm-rg" min="0" max="' + mx + '" step="1" value="' + SEL + '" aria-label="날짜 되감기">' +
      '<div class="tm-ax"><span>' + e(md(A[0])) + '</span><span>' + e(md(A[mx])) + '</span></div>';
    if (kk) h += '<p class="tm-k"><small>그날 아침 한 줄</small>' + e(kk.title) + '</p>';
    if (m){
      var a = 100 + sr / m, b = 100 + sh / m, df = Math.round(a) - Math.round(b);
      h += '<div class="tm-sum"><div><small>그날 말대로 했다면</small><b>' + Math.round(a) + '만원</b></div><div><small>그냥 다 들고 있었다면</small><b>' + Math.round(b) + '만원</b></div>' +
        '<div class="' + (df > 0 ? "win" : df < 0 ? "lose" : "") + '"><small>차이</small><b>' + (df === 0 ? "같아요" : won(df)) + '</b></div></div>' +
        '<span class="tm-n">' + m + '곳에 100만원씩 · ' + e(md(d)) + ' → ' + e(md(A[A.length - 1])) + ' · ✓ 맞음 ' + ok + ' · ✗ 틀림 ' + no + ' · 그 밖 ' + etc + '</span>';
    }
    h += '<div class="tm-t">' + rows.map(function(w){
      return '<div class="tm-r"><b>' + e(NM[w.k]) + '</b><span class="tm-s">' + (w.s0 <= 0 ? "현금" : w.s0 >= 100 ? "주식 100%" : "주식 " + w.s0 + "%") + '</span>' +
        '<span class="tm-p ' + cl(w.hold) + '">' + sg(w.hold) + '</span><i class="tm-v ' + w.v.c + '">' + w.v.t + '</i></div>'; }).join("") + '</div>' +
      '<span class="tm-n">가운데 숫자 = 그날부터 지금까지 그 지수가 움직인 폭 · 맞은 날도 틀린 날도 그대로 보여요 · 11/20부터 기록 · 지나온 결과이며 앞날 보장 아님</span>';
    return h;
  }

  /* ── 🛡 저울 ── */
  function scHtml(){
    var rows = []; ORD.forEach(function(k){ var w = walk(k, 0); if (w) rows.push(w); });
    if (!rows.length) return '<span class="tm-n">기록이 쌓이면 보여요</span>';
    var S = 0, M = 0, win = 0; rows.forEach(function(w){ S += w.saved; M += w.missed; if (w.rule > w.hold + 0.05) win++; });
    var n = rows.length, sv = S / n * 100, ms = M / n * 100, mx = Math.max.apply(null, rows.map(function(w){ return Math.max(w.saved, w.missed); })) || 1;
    var tilt = Math.max(-9, Math.min(9, (ms - sv) / Math.max(1, sv + ms) * 14));
    var h = '<div class="tm-bal"><div class="tm-beam" style="transform:rotate(' + tilt.toFixed(1) + 'deg)"><span class="l"><small>🛡 막아 준 하락</small><b>' + won(sv).replace(/^[+−]/, "") + '</b></span><span class="r"><small>💸 놓친 상승</small><b>' + won(ms).replace(/^[+−]/, "") + '</b></span></div><i class="tm-piv"></i></div>' +
      '<p class="tm-big ' + (sv > ms ? "win" : sv < ms ? "lose" : "") + '">1억이면 지금까지 <b>' + (Math.round(sv - ms) === 0 ? "비슷해요" : "규칙이 " + won(Math.abs(sv - ms)).replace(/^[+−]/, "") + (sv > ms ? " 앞서요" : " 뒤져요")) + '</b></p>' +
      '<span class="tm-n">' + n + '곳 평균 · ' + e(md(D.dates[0])) + ' → ' + e(md(D.dates[D.dates.length - 1])) + ' · 규칙이 앞선 곳 ' + win + '곳 / ' + n + '곳</span><div class="tm-t">';
    h += rows.sort(function(a, b){ return (b.saved - b.missed) - (a.saved - a.missed); }).map(function(w){
      var net = w.saved - w.missed;
      return '<div class="tm-b"><b>' + e(NM[w.k]) + '</b><span class="tm-bb"><i class="sv" style="width:' + (w.saved / mx * 100).toFixed(0) + '%"></i></span><span class="tm-bb"><i class="ms" style="width:' + (w.missed / mx * 100).toFixed(0) + '%"></i></span>' +
        '<em class="' + (net > 0.05 ? "win" : net < -0.05 ? "lose" : "") + '">' + won(net * 100) + '</em></div>'; }).join("") + '</div>' +
      '<p class="tm-lg"><i class="sv"></i>막아 준 하락 <i class="ms"></i>놓친 상승 · 오른쪽 = 1억 기준 차이</p>' +
      '<span class="tm-n">현금으로 쉰 몫만큼, 지수가 내린 날은 「막아 준 하락」, 오른 날은 「놓친 상승」으로 셈 · 규칙은 더 벌기보다 크게 잃지 않으려는 것 · 현금 이자·비용은 뺀 숫자 · 11/20부터 · 앞날 보장 아님</span>';
    return h;
  }

  /* ── 🎯 확률 성적표 ── */
  function bins(rows, h){
    var B = [[0, .45, "45% 아래"], [.45, .5, "45~50%"], [.5, .55, "50~55%"], [.55, .6, "55~60%"], [.6, 1.01, "60% 위"]], out = [], n = 0, sp = 0, sy = 0;
    rows.forEach(function(r){ var p = r["p" + h], y = r["y" + h]; if (p == null || y == null) return; n++; sp += p; sy += y;
      for (var i = 0; i < B.length; i++) if (p >= B[i][0] && p < B[i][1]){ var o = out[i] = out[i] || {t: B[i][2], n: 0, p: 0, y: 0}; o.n++; o.p += p; o.y += y; break; } });
    return {n: n, say: n ? sp / n * 100 : null, act: n ? sy / n * 100 : null, rows: out.filter(Boolean).map(function(o){ return {t: o.t, n: o.n, say: o.p / o.n * 100, act: o.y / o.n * 100}; })};
  }
  function calRow(t, n, say, act){
    var gap = act - say, thin = n < 8;
    return '<div class="tm-c' + (thin ? " thin" : "") + '"><b>' + e(t) + '</b><span class="tm-cb"><i class="say" style="left:' + Math.max(0, Math.min(100, say)).toFixed(0) + '%"></i><i class="act" style="width:' + Math.max(0, Math.min(100, act)).toFixed(0) + '%"></i></span>' +
      '<em>' + Math.round(act) + '%</em><small>' + n + '번' + (thin ? " · 적음" : Math.abs(gap) <= 7 ? " · 맞음" : gap < 0 ? " · 높게 말함" : " · 낮게 말함") + '</small></div>';
  }
  function calib(){
    var out = {}, P = D.ph && D.ph.rows || [];
    ["1", "5"].forEach(function(h){ out["d" + h] = bins(P, h); });
    return out;
  }
  function calHtml(){
    var h = "", R = null;
    try { (D.sc && D.sc.rows || []).forEach(function(r){ if (r.k === "report" && r.cal) R = r.cal; }); } catch(_) {}
    if (R && R.buckets){
      var bk = R.buckets.filter(function(b){ return b.n > 0; }), big = bk.filter(function(b){ return b.n >= 8; }), off = 0;
      big.forEach(function(b){ off += Math.abs(b.rate - (parseInt(b.bucket, 10) + 5)); });
      h += '<div class="tm-h"><b>📰 아침 시황리포트 예고</b><span>' + R.n + '번 채점</span></div>' +
        '<p class="tm-big">' + (big.length ? "말한 확률과 실제가 평균 <b>" + Math.round(off / big.length) + "%p</b> 차이" : "표본이 아직 적어요") + '</p><div class="tm-t">' +
        bk.map(function(b){ return calRow(b.bucket, b.n, parseInt(b.bucket, 10) + 5, b.rate); }).join("") + '</div>';
    }
    var C = calib();
    [["d1", "🎲 오를 확률 — 내일"], ["d5", "🎲 오를 확률 — 일주일"]].forEach(function(x){ var c = C[x[0]]; if (!c || !c.n) return;
      var gap = c.act - c.say;
      h += '<div class="tm-h"><b>' + x[1] + '</b><span>' + c.n + '번 채점</span></div>' +
        '<p class="tm-big ' + (Math.abs(gap) > 7 ? "lose" : "") + '">「오른다 ' + Math.round(c.say) + '%」라 했는데 실제 오른 건 <b>' + Math.round(c.act) + '%</b></p><div class="tm-t">' +
        c.rows.map(function(r){ return calRow(r.t, r.n, r.say, r.act); }).join("") + '</div>'; });
    if (!h) return '<span class="tm-n">채점 자료를 못 받았어요</span>';
    return h + '<p class="tm-lg"><i class="act"></i>실제로 맞은 비율 <i class="say"></i>앱이 말한 확률</p>' +
      '<span class="tm-n">막대가 세로 금에 닿으면 말한 대로 맞은 것 · 「오를 확률」은 10/14부터 내리는 장에서만 채점돼 높게 말한 쪽으로 치우쳤어요(일주일은 날이 겹쳐 실제 표본은 약 8주) · 표본이 더 쌓일 때까지 화면 확률 숫자는 그대로 두고, 실제 비율을 옆에 같이 적어요 · 앞날 보장 아님</span>';
  }

  /* ── 화면 ── */
  var TABS = [["tm", "📼 타임머신"], ["sc", "🛡 저울"], ["cal", "🎯 성적표"]];
  function body(){
    if (!D) return '<span class="tm-n">불러오는 중…</span>';
    return TAB === "sc" ? scHtml() : TAB === "cal" ? calHtml() : tmHtml();
  }
  function view(){
    css();
    return '<div id="tmv" class="tmv no-clp tidy-x ez-no" data-noemo="1"><div class="tm-tabs" role="tablist">' + TABS.map(function(t){ return '<button type="button" role="tab" data-tmtab="' + t[0] + '" aria-selected="' + (TAB === t[0]) + '" class="' + (TAB === t[0] ? "on" : "") + '">' + t[1] + '</button>'; }).join("") + '</div>' +
      '<section class="card tm-card no-clp" data-cz="done" data-xc="1" id="tmbody">' + body() + '</section></div>';
  }
  function paint(){
    var b = document.getElementById("tmbody"); if (!b) return;
    b.innerHTML = body();
    [].forEach.call(document.querySelectorAll("#tmv [data-tmtab]"), function(x){ var on = x.dataset.tmtab === TAB; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  }
  function load(){
    if (D || BUSY) return Promise.resolve(D); BUSY = true;
    return Promise.all([gj(RM + "hold_prob_log.json"), gj(RM + "say_log.json"), gj("archive/x/pb_today.json"), gj(RM + "scores.json"), gj("archive/x/prob_hist.json"), gj("archive/x/market_perf.json"), gj(RM + "say.json", 120000)]).then(function(r){
      BUSY = false; D = build(r[0], r[1], r[2], r[3], r[4], r[5], r[6]); window.__tmData = D; note(); return D; }, function(){ BUSY = false; return null; });
  }
  /* 🎲 오를 확률 화면 맨 아래에 실제 비율 한 줄(숫자는 안 바꿈) */
  function note(){
    try { var el = document.getElementById("prcal"); if (!el || !D) return; var C = calib(), a = C.d1, b = C.d5; if (!a.n) return;
      el.innerHTML = '📏 지금까지 실제 — 내일 「오른다 ' + Math.round(a.say) + '%」 → 실제 ' + Math.round(a.act) + '% (' + a.n + '번)' + (b.n ? ' · 일주일 「' + Math.round(b.say) + '%」 → 실제 ' + Math.round(b.act) + '% (' + b.n + '번)' : '') + ' · <button type="button" class="tm-lk" data-go="tm" data-tmopen="cal">확률 성적표 ›</button>'; } catch(_) {}
  }
  document.addEventListener("click", function(ev){
    var t = ev.target.closest && ev.target.closest("[data-tmtab],[data-tmstep],[data-go='tm']"); if (!t) return;
    if (t.dataset.go === "tm"){ if (t.dataset.tmopen) TAB = t.dataset.tmopen; if (typeof window.go === "function"){ go("tm"); window.scrollTo(0, 0); } return; }
    if (t.dataset.tmtab){ TAB = t.dataset.tmtab; paint(); return; }
    if (t.dataset.tmstep){ SEL += +t.dataset.tmstep; paint(); }
  });
  document.addEventListener("input", function(ev){ var t = ev.target; if (!t || !t.classList || !t.classList.contains("tm-rg")) return; SEL = +t.value;
    var b = document.getElementById("tmbody"); if (!b) return; var y = window.scrollY; b.innerHTML = body(); var r = b.querySelector(".tm-rg"); if (r) r.focus({preventScroll: true}); window.scrollTo(0, y); });

  var V0 = window.hubView, I0 = window.hubInit;
  window.hubView = function(key){ if (key === "tm") return view(); return V0 ? V0(key) : ""; };
  window.hubInit = function(key){ if (key === "tm"){ load().then(paint); return; } if (I0) I0(key); if (key === "prob") load(); };
  window.__tm = {load: load, walk: walk, calib: function(){ return D ? calib() : null; }, note: function(){ load().then(note); }, tab: function(t){ TAB = t; }};

  var CSSON = false;
  function css(){
    if (CSSON) return; CSSON = true;
    var s = document.createElement("style"); s.textContent =
      ".tmv{display:grid;gap:10px}.tm-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}" +
      ".tm-tabs button{min-height:44px;padding:8px 4px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--sub);font:inherit;font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".tm-tabs button.on{background:var(--acc);border-color:var(--acc);color:#fff}" +
      ".tm-card{padding:14px}.tm-n{display:block;margin:8px 0 0;font-size:12.5px;line-height:1.55;color:var(--sub);word-break:keep-all}" +
      ".tm-sl{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;align-items:center}.tm-sl button{height:48px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--text);font-size:16px}.tm-sl button:disabled{opacity:.3}" +
      ".tm-sd{text-align:center;min-width:0}.tm-sd b{display:block;font-size:26px;font-weight:900;letter-spacing:-.5px;font-variant-numeric:tabular-nums}.tm-sd small{display:block;font-size:12.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".tm-rg{width:100%;margin:12px 0 2px;height:28px;accent-color:var(--acc)}.tm-ax{display:flex;justify-content:space-between;font-size:11.5px;color:var(--dim);font-variant-numeric:tabular-nums}" +
      ".tm-k{margin:10px 0 0;padding:9px 11px;border-radius:10px;background:var(--panel2);font-size:13px;line-height:1.5;word-break:keep-all}.tm-k small{display:block;font-size:11.5px;color:var(--dim)}" +
      ".tm-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:12px}.tm-sum div{padding:9px 6px;border-radius:10px;background:var(--panel2);text-align:center;min-width:0}.tm-sum small{display:block;font-size:11px;color:var(--sub);line-height:1.3;word-break:keep-all}.tm-sum b{display:block;margin-top:3px;font-size:17px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-sum .win b,.tm-big.win b,.tm-b em.win{color:#2fb37a}.tm-sum .lose b,.tm-big.lose b,.tm-b em.lose{color:#e0913a}" +
      ".tm-t{margin-top:10px;display:grid}.tm-r{display:grid;grid-template-columns:minmax(0,1fr) 62px 56px 74px;gap:5px;align-items:center;padding:9px 0;border-top:1px solid var(--line);font-size:13.5px}" +
      "#tmv .tm-r b,#tmv .tm-b b,#tmv .tm-c b{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tm-s{font-size:12.5px;color:var(--sub);white-space:nowrap}.tm-p{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}" +
      ".tm-v{font-style:normal;font-size:12px;font-weight:700;text-align:center;padding:4px 0;border-radius:8px;background:var(--panel2);color:var(--sub);white-space:nowrap}.tm-v.ok{background:rgba(47,179,122,.16);color:#2fb37a}.tm-v.no{background:rgba(224,145,58,.16);color:#e0913a}" +
      ".tm-bal{position:relative;height:104px;margin:6px 0 0}.tm-beam{position:absolute;left:6%;right:6%;top:18px;height:4px;border-radius:2px;background:var(--sub);transform-origin:50% 50%;transition:transform .5s}" +
      ".tm-beam span{position:absolute;top:8px;width:46%;padding:8px 4px;border-radius:10px;background:var(--panel2);text-align:center}.tm-beam .l{left:0}.tm-beam .r{right:0}.tm-beam small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap}.tm-beam b{display:block;font-size:16px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-piv{position:absolute;left:50%;top:14px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--text)}" +
      ".tm-big{margin:6px 0 0;font-size:15px;line-height:1.45;text-align:center;word-break:keep-all}.tm-big b{font-size:19px;font-weight:900}" +
      ".tm-b{display:grid;grid-template-columns:76px minmax(0,1fr) minmax(0,1fr) 84px;gap:6px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:13px}.tm-bb{height:10px;border-radius:5px;background:var(--panel2);overflow:hidden}.tm-bb i{display:block;height:100%;border-radius:5px}" +
      ".tm-bb .sv,.tm-lg .sv{background:#2fb37a}.tm-bb .ms,.tm-lg .ms{background:#e0913a}.tm-b em{font-style:normal;text-align:right;font-weight:700;font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-lg{margin:10px 0 0;font-size:12px;color:var(--sub)}.tm-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 8px;vertical-align:-1px}.tm-lg i:first-child{margin-left:0}.tm-lg .act{background:var(--acc)}.tm-lg .say{width:3px;background:var(--text)}" +
      ".tm-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}.tm-h:first-child{margin-top:0;padding-top:0;border-top:0}.tm-h b{font-size:15px;font-weight:900}.tm-h span{font-size:12px;color:var(--sub);white-space:nowrap}" +
      ".tm-c{display:grid;grid-template-columns:72px minmax(0,1fr) 40px;gap:6px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:13px}.tm-c small{grid-column:2/4;font-size:11.5px;color:var(--sub);margin-top:-3px}.tm-c.thin{opacity:.55}" +
      ".tm-cb{position:relative;height:12px;border-radius:6px;background:var(--panel2)}.tm-cb .act{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:var(--acc)}.tm-cb .say{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1px;border-radius:2px;background:var(--text);z-index:1}" +
      ".tm-c em{font-style:normal;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.tm-lk{border:0;background:none;color:var(--acc);font:inherit;font-weight:700;padding:6px 0;text-decoration:underline}" +
      ":root[data-ui=light] .tm-tabs button.on{color:#fff}";
    document.head.appendChild(s);
  }
})();
;
__bk(112);
/* ======== selfcheck.js ======== */
/* CH Investing — 🩺 실기기 자가 진단 (12/11 냉정 분석 10차 C12 — 사용자 「C 12 진행」)
   지금까지 화면 확인은 전부 PC 크롬 390px 흉내였고, 깨진 화면은 사용자가 먼저 발견했음(11/30 「이게 뭐냐 쫌」 · 12/7 「지키기·코스피가 두 줄로 꺾임」).
   → 실제 휴대폰이 화면을 그린 뒤 스스로 세 가지를 잼:
     ① 옆으로 넘침 — 화면 폭 밖으로 나간 칸(옆으로 미는 줄·잘라 숨기는 칸 안은 뺌)
     ② 짧은 낱말 두 줄 꺾임 — 6자 안쪽 단추·이름표가 두 줄 이상
     ③ 글자 잘림 — 한 줄로 못 박은 칸에서 글이 … 로 잘렸는데 4자도 안 보임
   보내는 것: 화면 이름 · 칸의 class 이름 · 넘친 px 구간 · 화면 폭 구간 · 글자 크기 배율 — 그게 전부(글 내용·이름·입력값·기기 번호 없음)
   길: early.js chErr("layout") → 10분에 한 번·앱 내릴 때 → usage.py → archive/x/errors.json → 🩺 건강검진(2대 이상·5번 이상이면 문제) → 자가 업그레이드가 고침
   화면엔 아무것도 안 그림 · 화면당 하루 한 번만 · 쉬는 틈(requestIdleCallback)에만 */
(function(){
  if (!window.chErr || !document.querySelectorAll) return;
  var DONE = {}, DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), KEY = "sc_done";
  try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); if (o.day === DAY) DONE = o.s || {}; } catch(_) {}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify({day: DAY, s: DONE})); } catch(_) {} }
  function tab(){ return String((typeof window.curKey === "function" && window.curKey()) || (typeof window.cur !== "undefined" && window.cur) || (location.hash || "#home").slice(1) || "home").slice(0, 12); }
  function name(el){ var c = (typeof el.className === "string" ? el.className : "").trim().split(/\s+/).slice(0, 2).join(".");
    var p = el.parentElement, pc = p && typeof p.className === "string" ? p.className.trim().split(/\s+/)[0] : "";
    return (el.id ? "#" + el.id : c ? "." + c : el.tagName.toLowerCase()) + (pc ? "<" + pc : ""); }
  function clipped(el, root){ for (var p = el.parentElement; p && p !== root; p = p.parentElement){ var s = getComputedStyle(p); if (/hidden|auto|scroll|clip/.test(s.overflowX)) return true; } return false; }
  function wb(){ var w = document.documentElement.clientWidth; return "w" + Math.round(w / 10); }            // 390 → w39
  function fb(){ var f = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; return "f" + Math.round(f); }
  function pxb(n){ return n < 6 ? "~5" : n < 16 ? "6~15" : n < 40 ? "16~39" : "40+"; }
  function scan(){
    var root = document.getElementById("main"); if (!root) return [];
    var W = document.documentElement.clientWidth, out = [], seen = {}, els = root.getElementsByTagName("*"), n = Math.min(els.length, 2500);
    function add(kind, el, more){ var k = kind + " " + name(el); if (seen[k] || out.length >= 6) return; seen[k] = 1; out.push(kind + " · " + name(el) + (more ? " · " + more : "")); }
    for (var i = 0; i < n; i++){
      var el = els[i], r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0) continue;
      var cs = null;
      if (r.right > W + 2 || r.left < -2){ cs = getComputedStyle(el); if (cs.position !== "fixed" && cs.visibility !== "hidden" && !clipped(el, root)) add("넘침", el, pxb(Math.round(Math.max(r.right - W, -r.left))) + "px"); }
      if (el.children.length === 0 || /^(BUTTON|B|SPAN|SMALL|EM|I|LABEL|TH|TD)$/.test(el.tagName)){
        var t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (!t) continue;
        /* 🔧 1/1 자가 업그레이드: 글자 없는 그림 글자(🌐 같은 이모지 = 길이 2)를 44px 네모에 담은 아이콘(🏠 .hg-i)을 「두 줄」로 잘못 셈 → 글자·숫자가 있을 때만 */
        if (el.children.length === 0 && t.length >= 2 && t.length <= 6 && !/\s/.test(t) && /[0-9A-Za-z\u3131-\uD79D]/.test(t)){ cs = cs || getComputedStyle(el); var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
          if (cs.display !== "inline" && r.height > lh * 1.8 && r.height < lh * 4) add("두줄", el, t.length + "자"); }
        if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0){ cs = cs || getComputedStyle(el);
          if (cs.textOverflow === "ellipsis" && cs.whiteSpace === "nowrap"){ var per = parseFloat(cs.fontSize) || 14; if (el.clientWidth < per * 4 && t.length > 4) add("잘림", el, ""); } }
      }
    }
    if (document.documentElement.scrollWidth > W + 2 && !out.some(function(x){ return x.indexOf("넘침") === 0; })) out.push("넘침 · 화면 전체 · " + pxb(document.documentElement.scrollWidth - W) + "px");
    return out;
  }
  function run(){
    var t = tab(); if (DONE[t]) return; DONE[t] = 1; save();
    var res = []; try { res = scan(); } catch(_) { return; }
    res.forEach(function(m){ window.chErr("layout", m + " · " + wb() + " " + fb(), "", ""); });
    window.__scLast = {tab: t, res: res};
  }
  var T = null;
  function plan(){ try { if (navigator.webdriver) return; } catch(_) {}   // 자동 검진 로봇은 안 보냄
    clearTimeout(T); T = setTimeout(function(){ (window.requestIdleCallback || function(f){ setTimeout(f, 200); })(run); }, 6000); }
  window.addEventListener("hashchange", plan);
  if (document.readyState === "complete") plan(); else window.addEventListener("load", plan);
  window.__selfcheck = {scan: scan, run: function(){ DONE = {}; run(); return window.__scLast; }};
})();
;
__bk(113);
/* ======== harvest.js ======== */
/* CH Investing — 🍂 30일 가을걷이 (12/11 냉정 분석 10차 C14 — 사용자 「C 14 진행」)
   30일 동안 앱 전체에서 2번 이하로 펼쳐진 카드는 그 화면 맨 아래 「🍂 덜 쓰는 카드」 줄 뒤로 접어 둠 — 지우지 않음 · 한 번 누르면 다 보임(그 화면은 계속 다 보임).
   근거 = archive/x/usage_pub.json 의 「카드 · 화면:제목」 횟수(12/11부터 셈 · 기기 번호·이름 없음).
   ⚠ 카드 펼치기는 12/11 전엔 세지 않았음 → 28일치가 쌓이기 전에는 아무것도 안 접음(느낌이 아니라 숫자로만). 가장 이르면 2027-01-08부터 작동.
   안 건드리는 것: 🏠 오늘 첫 화면(🧱 4칸 약속이 따로 있음) · 연구실 목록(운세·단타 포함) · 사용자가 펼쳐 둔 카드 · 생긴 지 14일 안 된 카드(이 휴대폰이 처음 본 날 기준) */
(function(){
  var MIN_DAYS = 28, MAX_N = 2, NEW_DAYS = 14, U = null, T0 = 0;
  var SKIP = {home: 1, lab: 1, send: 1, tm: 1, tax: 1, prop: 1};
  function day(){ return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function dd(a, b){ return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function lab(k){ return ("카드 · " + k).replace(/\s+/g, " ").trim().slice(0, 28).replace(/[\ud800-\udbff]$/, ""); }
  function store(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "{}") || {}; localStorage.setItem(k, JSON.stringify(v)); } catch(_) { return {}; } }
  function stats(P){
    var D = P && P.days || {}, ks = Object.keys(D).sort(), first = null, cnt = {}, t = day();
    ks.forEach(function(d){ var tp = D[d].taps || {}, has = false; for (var k in tp) if (k.indexOf("카드 · ") === 0){ has = true; if (dd(d, t) <= 30) cnt[k] = (cnt[k] || 0) + tp[k]; } if (has && !first) first = d; });
    return {first: first, span: first ? dd(first, t) : 0, cnt: cnt};
  }
  function run(){
    var tab = window.cur, main = document.getElementById("main"); if (!U || !tab || SKIP[tab] || !main) return;
    if (U.span < MIN_DAYS) return;
    var all = store("hv_all"), seen = store("hv_seen"), t = day(), ch = false, hid = [];
    [].forEach.call(main.querySelectorAll(".cz[data-czk]"), function(c){
      var k = c.dataset.czk; if (!seen[k]){ seen[k] = t; ch = true; }
      var off = !all[tab] && c.classList.contains("cz-on") && dd(seen[k], t) >= NEW_DAYS && (U.cnt[lab(k)] || 0) <= MAX_N;
      c.classList.toggle("hv-off", off); if (off) hid.push(c);
    });
    if (ch) store("hv_seen", seen);
    var bar = document.getElementById("hvbar");
    if (!hid.length){ if (bar) bar.remove(); return; }
    if (!bar){ bar = document.createElement("button"); bar.type = "button"; bar.id = "hvbar"; bar.className = "hv-bar"; main.appendChild(bar);
      bar.addEventListener("click", function(){ var a = store("hv_all"); a[window.cur] = 1; store("hv_all", a); run(); }); }
    else if (bar !== main.lastElementChild) main.appendChild(bar);
    var tx = "🍂 30일 동안 거의 안 열린 카드 " + hid.length + "개는 접어 뒀어요 · 모두 보기 ▾"; if (bar.textContent !== tx) bar.textContent = tx;
  }
  function load(){ if (U && Date.now() - T0 < 3600e3) return; T0 = Date.now();
    if (!window.getJSON) return; getJSON("archive/x/usage_pub.json?" + Math.floor(Date.now() / 3600e3), {ttl: 3600e3}).then(function(P){ U = stats(P); window.__hv = {span: U.span, first: U.first, n: Object.keys(U.cnt).length}; run(); }).catch(function(){}); }
  var s = document.createElement("style"); s.textContent = ".cz.hv-off{display:none!important}.hv-bar{display:block;width:100%;margin:6px 0 14px;padding:13px 12px;border:1px dashed var(--line);border-radius:14px;background:none;color:var(--sub);font:inherit;font-size:13px;line-height:1.45;text-align:center;word-break:keep-all}";
  document.head.appendChild(s);
  setTimeout(load, 5000); setInterval(function(){ load(); run(); }, 4000);
  window.__harvest = {run: run, stats: stats, set: function(u){ U = u; run(); }};
})();
;
__bk(114);
/* ======== shelter.js ======== */
/* 🛟 12/11 대피소 안내 띠 (사용자 「같은 어플이 두 개가 된거네」 → 「ㅇㅇ」)
   오라클 서버의 비상용 사본(https://168-110-49-71.sslip.io/market/lab/app/)에서 열었을 때만 맨 위에 띠 한 줄.
   원래 앱(github.io)에서는 아무것도 안 함. 띠를 누르면 원래 앱으로 감. 닫을 수 없음(섞어 쓰지 않게). */
(function(){
  var on = false;
  try { on = /sslip\.io$/.test(location.hostname) || /\/market\/lab\/app\//.test(location.pathname) || localStorage.getItem("shelter_test") === "1"; } catch(_) {}
  if (!on) return;
  var HOME = "https://chkchp0702-spec.github.io/daily-app/";
  function add(){
    if (document.getElementById("shbar")) return;
    var h = document.querySelector("header"); if (!h) return setTimeout(add, 300);
    var a = document.createElement("a"); a.id = "shbar"; a.href = HOME; a.className = "sh-bar";
    a.innerHTML = '<b>🛟 비상용 사본</b><span>시세는 하루 한 번만 새로 받아요 · 평소엔 원래 앱을 쓰세요</span><i>원래 앱 ›</i>';
    h.parentNode.insertBefore(a, h);
    var s = document.createElement("style"); s.textContent =
      ".sh-bar{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 14px 8px;background:#fff1d6;color:#7a4b00;border-bottom:1px solid #f0c97a;font-size:12.5px;line-height:1.35;text-decoration:none}" +
      ".sh-bar b{flex:none;font-weight:800;white-space:nowrap}.sh-bar span{flex:1;min-width:0;word-break:keep-all}.sh-bar i{flex:none;font-style:normal;font-weight:800;white-space:nowrap;padding:6px 10px;border-radius:999px;background:#7a4b00;color:#fff1d6}";
    document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
;
__bk(115);
/* ======== pro1226.js ======== */
/* CH Investing — ✨ 12/26 마감 다듬기(사용자 「어플 디자인·편의성 상업용 이상 수준으로 개선 · 시작해」)
   기능·글은 그대로 두고 「겉」만 한 벌로 맞춤 — 지우려면 index.html 📦list 에서 이 줄만 빼면 원래대로.
   디자인  ① 카드 한 벌: 테두리 선 대신 옅은 그림자 · 둥글기 18px 로 통일(오늘·시장·종목·제안서·상품)
           ② 숫자 자리 맞춤(tabular) · 제목 자간·줄바꿈 균형 · 글자 매끈하게
           ③ 머리줄·아래 탭: 반투명 유리 · 스크롤하면 머리줄에 실선 · 아래 탭 위 막대 대신 아이콘이 살짝 뜸
           ④ 누르면 살짝 눌리는 반응 · 펼칠 때 부드럽게 · 키보드 초점 테두리 · 회색 탭 번쩍임 없앰
           ⑤ 종목 탭: 바탕에 그냥 놓여 있던 글을 흰 카드에 담음
   편의성  ⑥ 맨 위에서 아래로 당기면 새로고침(손 떼기 전 「놓으면 새로고침」 표시 · 90px 넘게 당겨야 함 · 창·시트 안에서는 안 됨)
           ⑦ 입력칸 글자 16px↑ (아이폰이 입력할 때 화면을 확대하지 않게)
           ⑧ 옆으로 미는 칩 줄 스크롤바 감춤
   2회차   ⑨ 글자 대비 올림(빨강·파랑 숫자 · 흐린 카드) ⑩ 작은 단추 누름 영역 넓힘
   움직임 줄이기(prefers-reduced-motion) 켜진 기기에서는 움직임 없음. */
(function(){
  "use strict";
  var D = document, H = D.documentElement;
  if (/[?&]embed=1/.test(location.search) || /[?&]nopro=1/.test(location.search)) return;
  try { if (localStorage.getItem("pro_off") === "1") return; } catch(e) {}
  H.setAttribute("data-pro", "1");
  var P = "html[data-pro] ", L = "html[data-pro][data-ui=light] ";
  var CARD = ["#main .card:not(.mn-c)", ".mk-card:not(.hot)", ".say-sh", ".say-why", "#saylist", "#hpgo", ".pb3>.pb-c:not(.pb-or)", ".pb3>.pb-fold", "#sayhero>button.say-l", "#main>button.say-l", ".ez-open", "#msbar",
              ".say-ts>div", ".mg-kv>div", ".bo-c", "#qaprop", "#pickbox", "#mnbox>section.mn-c"];
  var R18 = [".mk-card:not(.mk-why)", ".say-sh", "#saylist", "#hpgo", ".pb3>.pb-c", ".pb3>.pb-fold", "#sayhero>button.say-l", "#main>button.say-l", ".ez-open", "#msbar", ".say-ts>div", ".mg-kv>div", "#qaprop", "#main .card:not(.mn-c)"];
  function each(list, pre){ return list.map(function(s){ return pre + s; }).join(","); }
  var css =
    P + "{-webkit-tap-highlight-color:transparent}" +
    P + "body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;font-variant-numeric:tabular-nums;text-rendering:optimizeLegibility}" +
    P + "h1," + P + "h2," + P + "h3," + P + ".mk-h1," + P + ".tt-h," + P + ".say-shh b{letter-spacing:-.02em;text-wrap:balance}" +
    P + "#main p{text-wrap:pretty}" +
    P + "::selection{background:rgba(47,111,228,.22)}" +
    P + "input," + P + "textarea," + P + "select{caret-color:var(--acc)}" +
    "@media (pointer:coarse){" + P + "input:not([type=range]):not([type=checkbox]):not([type=radio])," + P + "textarea," + P + "select{font-size:max(16px,1em)!important}}" +
    /* ① 카드 한 벌 (밝은 화면) */
    L + "{--pro-sh:0 1px 2px rgba(20,28,45,.04),0 6px 18px rgba(20,28,45,.05);--pro-sh2:0 2px 4px rgba(20,28,45,.05),0 14px 30px rgba(20,28,45,.10)}" +
    each(CARD, L) + "{border-color:transparent!important;box-shadow:var(--pro-sh)!important}" +
    L + ".pb3>.pb-c.pb-or{border-color:rgba(25,31,40,.10)!important;box-shadow:var(--pro-sh2)!important}" +
    L + ".mk-card.hot{box-shadow:var(--pro-sh2)!important}" +
    each(R18, P) + "{border-radius:18px!important}" +
    P + ".say-head{border-radius:20px!important}" +
    /* ⑤ 종목 탭 — 맨바탕 글을 카드에 */
    P + "#pickbox{background:var(--panel);border-radius:18px;padding:2px 15px 8px;margin-bottom:12px}" +
    P + "#mnbox>section.mn-c{background:var(--panel)!important;border-radius:18px!important;padding:2px 15px 14px!important;border-width:0!important}" +
    P + "#pickbox .pk-r{background:var(--panel2)!important;border-color:transparent!important;border-radius:14px!important}" +
    /* ③ 머리줄·아래 탭 */
    L + "header{background:rgba(244,246,250,.84)!important;-webkit-backdrop-filter:saturate(180%) blur(20px)!important;backdrop-filter:saturate(180%) blur(20px)!important}" +
    P + "header{transition:box-shadow .2s ease}" +
    "html[data-pro].pro-sc header{box-shadow:0 1px 0 rgba(20,28,45,.09),0 6px 16px rgba(20,28,45,.04)}" +
    "html[data-pro][data-ui=dark].pro-sc header{box-shadow:0 1px 0 rgba(255,255,255,.08)}" +
    L + "#bnav{background:rgba(255,255,255,.86)!important;border-top-color:rgba(20,28,45,.07)!important;-webkit-backdrop-filter:saturate(180%) blur(20px)!important;backdrop-filter:saturate(180%) blur(20px)!important}" +
    P + "#bnav button.on:before{display:none!important}" +
    L + "#bnav button{color:#8b95a1}" + L + "#bnav button.on{color:var(--text)}" +
    P + "#bnav button .i{opacity:1!important;filter:none!important;transition:transform .22s cubic-bezier(.3,1.5,.6,1)}" +
    P + "#bnav button.on .i{transform:translateY(-1px) scale(1.08)}" +
    P + "#bnav button:active .i{transform:scale(.86)}" +
    /* ④ 누름 반응 · 초점 · 펼침 */
    P + "button," + P + "summary," + P + "a," + P + "[role=button]{touch-action:manipulation}" +
    P + "#main button," + P + "#main summary," + P + "#main a," + P + ".tabs .tab{transition:transform .12s ease,filter .12s ease,background-color .15s ease,border-color .15s ease,color .15s ease}" +
    P + "#main button:active," + P + "#main summary:active," + P + "#main a:active," + P + ".tabs .tab:active{transform:scale(.985);filter:brightness(.96)}" +
    P + "#main button:disabled:active{transform:none;filter:none}" +
    P + ":focus-visible{outline:2px solid var(--acc);outline-offset:2px}" +
    P + ":focus:not(:focus-visible){outline:none}" +
    "@keyframes proIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}" +
    P + "#main details[open]>*:not(summary){animation:proIn .2s ease-out both}" +
    /* ⑧ 칩 줄 스크롤바 */
    P + ".tabs," + P + ".seg2," + P + ".pb-fc," + P + ".mk-ch{scrollbar-width:none}" +
    P + ".tabs::-webkit-scrollbar," + P + ".seg2::-webkit-scrollbar," + P + ".pb-fc::-webkit-scrollbar," + P + ".mk-ch::-webkit-scrollbar{display:none}" +
    /* ⑨ 12/26 2회차 — 읽기 어려운 글자 대비 올림(밝은 화면 · WCAG 4.5:1 기준으로 자동 점검: 글 1,350개 중 215개 미달 → 대부분 빨강·파랑 숫자)
          빨강 #f04452(흰 바탕 3.7:1) → #d42a38(5.0) · 파랑 #3182f6(3.7) → #1b64da(5.4) · 어두운 화면용 밝은 색이 밝은 화면에 그대로 쓰이던 곳 · 종목 탭 「기다리는 중」 카드 통째 흐림(2.4:1) → 글자색만 한 단계 옅게 */
    L + "{--up:#d42a38;--down:#1b64da}" +
    L + "#main .up," + L + "#main .u:not(i):not(svg *){color:#d42a38!important}" + L + "#main .dn," + L + "#main .down{color:#1b64da!important}" +
    L + ".say-head .up," + L + ".say-head .dn," + L + ".say-cta .up," + L + ".say-cta .dn{color:inherit!important}" +
    L + "#pickbox .pk-r.off{opacity:1!important}" + L + "#pickbox .pk-r.off b," + L + "#pickbox .pk-r.off .pk-s{color:var(--sub)!important}" +
    L + "#pickbox .pk-r.off .pk-p," + L + "#pickbox .pk-r.off .pk-w," + L + "#pickbox .pk-r.off em," + L + "#pickbox .pk-r.off .tk2{color:var(--dim)!important}" +
    L + ".pp-reg .ok{color:#147a4b!important}" + L + ".pp-reg .no{color:#b3261e!important}" + L + ".pp-need{color:#d42a38!important}" + L + ".pp-warn{color:#b3261e!important}" +
    /* ⑩ 작은 단추 누름 영역 넓힘(모양은 그대로 · 보이지 않는 여백) — 머리줄 찾기·설정·보내기 단추 28~34px → 44px↑ (#gdbtn 은 guide.js 가 :after 를 고리 그림에 써서 뺌) */
    P + "#gsbtn," + P + "#uibtn," + P + "#opbtn," + P + ".lv-go," + P + ".at-go," + P + ".x23-lk{position:relative}" +
    P + "#gsbtn:after," + P + "#uibtn:after," + P + "#opbtn:after{content:'';position:absolute;left:-3px;right:-3px;top:-8px;bottom:-8px}" +
    P + ".lv-go:after," + P + ".at-go:after," + P + ".x23-lk:after{content:'';position:absolute;left:-4px;right:-4px;top:-7px;bottom:-7px}" +
    /* ⑥ 당겨서 새로고침 표시 */
    "#proptr{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:200;transform:translate(-50%,-70px);display:flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;" +
      "background:var(--panel);color:var(--sub);font-size:14px;font-weight:700;box-shadow:0 4px 18px rgba(20,28,45,.16);pointer-events:none;opacity:0;white-space:nowrap}" +
    "#proptr.on{color:var(--acc)}" +
    "#proptr i{width:16px;height:16px;border-radius:50%;border:2.5px solid currentColor;border-top-color:transparent;display:inline-block}" +
    "#proptr.go i{animation:proSpin .7s linear infinite}@keyframes proSpin{to{transform:rotate(360deg)}}" +
    "@media (prefers-reduced-motion:reduce){" + P + "*{animation-duration:.01ms!important;transition-duration:.01ms!important}}";
  function put(){
    var s = D.getElementById("pro1226css");
    if (!s) { s = D.createElement("style"); s.id = "pro1226css"; s.textContent = css; }
    (D.body || D.head).appendChild(s);            // 다른 파일이 나중에 넣는 스타일보다 뒤에 오도록 맨 끝에
  }
  put(); if (D.readyState !== "complete") window.addEventListener("load", function(){ setTimeout(put, 1200); });

  /* ③ 스크롤하면 머리줄 실선 */
  var tick = false;
  function onSc(){ tick = false; var y = window.pageYOffset || H.scrollTop || 0; H.classList.toggle("pro-sc", y > 6); }
  window.addEventListener("scroll", function(){ if (!tick) { tick = true; requestAnimationFrame(onSc); } }, {passive: true});

  /* ⑥ 당겨서 새로고침 */
  var NEED = 90, y0 = null, x0 = 0, pull = 0, el = null, busy = false;
  function ind(){ if (!el) { el = D.createElement("div"); el.id = "proptr"; el.setAttribute("aria-live", "polite"); el.innerHTML = "<i></i><span></span>"; D.body.appendChild(el); } return el; }
  function blocked(t){
    for (var n = t; n && n !== D.body && n !== H; n = n.parentNode) {
      if (n.nodeType !== 1) continue;
      if (n.id === "main") continue;
      var tag = n.tagName; if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "CANVAS") return true;
      var cs = getComputedStyle(n);
      if (cs.position === "fixed") return true;                                             // 창·시트·아래 탭·떠 있는 단추
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 2) return true;   // 안에서 따로 스크롤되는 칸
    }
    return false;
  }
  D.addEventListener("touchstart", function(e){
    y0 = null; if (busy || e.touches.length !== 1) return;
    if ((window.pageYOffset || H.scrollTop || 0) > 0) return;
    if (blocked(e.target)) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; pull = 0;
  }, {passive: true});
  D.addEventListener("touchmove", function(e){
    if (y0 === null) return;
    var dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
    if ((window.pageYOffset || H.scrollTop || 0) > 0 || (pull < 12 && dx > Math.abs(dy))) { y0 = null; hide(); return; }
    pull = dy; if (dy < 24) { hide(); return; }
    var b = ind(), on = dy >= NEED; b.classList.toggle("on", on); b.lastChild.textContent = on ? "놓으면 새로고침" : "당겨서 새로고침";
    b.style.transition = "none"; b.style.opacity = String(Math.min(1, (dy - 24) / 40)); b.style.transform = "translate(-50%," + Math.min(18, (dy - 24) * 0.5 - 30) + "px)";
  }, {passive: true});
  function hide(){ if (el && !busy) { el.style.transition = "transform .2s ease,opacity .2s ease"; el.style.opacity = "0"; el.style.transform = "translate(-50%,-70px)"; } }
  function end(){
    if (y0 === null) return; var go = pull >= NEED; y0 = null;
    if (!go) { hide(); return; }
    busy = true; var b = ind(); b.classList.add("go"); b.lastChild.textContent = "새로고침 중…";
    try { if (window.getJSONdrop) getJSONdrop(); } catch(e) {}
    setTimeout(function(){ try { location.reload(); } catch(e) { busy = false; hide(); } }, 350);
  }
  D.addEventListener("touchend", end, {passive: true}); D.addEventListener("touchcancel", function(){ y0 = null; hide(); }, {passive: true});
})();
;
__bk(116);
/* ======== pro1227.js ======== */
/* CH Investing — ✨ 12/27 마감 다듬기 2 (사용자 「그래픽과 사용성 상업용 이상으로 업그레이드 해」)
   pro1226.js 와 같은 방식 — 기능·글·숫자는 그대로 두고 「겉」과 「손맛」만. 지우려면 index.html 📦list 에서 이 줄만 빼면 원래대로
   (주소 뒤 ?nopro=1 로 견줘 보기 · pro1226 과 같이 꺼짐).
   먼저 잰 것(16개 화면 × 밝은/어두운 · 390px): 읽기 어려운 글자 92 · 36px 못 되는 단추 181 · 화면 옮길 때 가로로 23px 넘침(🏠 오늘) ·
     ⚙️ 보기 설정 「글자」 단추가 세로로 꺾임(보/통 · 크/게) · 아래 탭 뒤로 글자가 비침 · 불러오는 동안 맨 아래 안내문이 화면 가운데 뜸
   그래픽  ① 어두운 화면 등락 숫자 밝게(파랑 #3182f6 → #6aa5ff · 빨강 #e5484d → #ff7378 — 색 칠한 칸 위에서 2.3:1 이던 것)
           ② 밝은 화면: 주황 글자·노랑 단추 흰 글자·파란 단추 작은 글자·잠긴 제안서 칸 안내 대비 올림
           ③ 13곳 타일: 굵은 검은 점선 → 가는 점선 · 주식 몫 글자 진하게
           ④ 아래 탭: 뒤 글자 안 비치게 · 옆으로 미는 칩 줄은 끝이 흐려져 「더 있음」이 보임
           ⑤ ⚙️ 보기 설정: 넓게 · 단추 한 줄 · 뒤 화면 어둡게 · 화면보다 길면 안에서 스크롤
   사용성  ⑥ 작은 단추 누름 영역 넓힘(장 분위기 점 8px · 접기 · 더 보기 · 설명 · 고정 순서로 · 고객 질문 줄)
           ⑦ 화면 옮길 때 가로 넘침 막음(미끄러져 들어오는 동안 화면이 살짝 줄었다 돌아오던 것)
           ⑧ 불러오는 동안 맨 아래 안내문 감춤   ⑨ 🎲 이익 확률 큰 % 숫자 7px 넘침 고침
           ⑩ 시황 맨 위 「고객께」 한마디: 흰 바탕 연파랑 큰 글자 → 인용 상자 · 「더 보기」 카드 아래로 */
(function(){
  "use strict";
  var D = document, H = D.documentElement;
  if (/[?&]embed=1/.test(location.search) || /[?&]nopro=1/.test(location.search)) return;
  try { if (localStorage.getItem("pro_off") === "1") return; } catch(e) {}
  H.setAttribute("data-pro2", "1");
  var P = "html[data-pro2] ", L = "html[data-pro2][data-ui=light] ", K = "html[data-pro2][data-ui=dark] ";
  var css =
    /* ⑦ 가로 넘침 */
    /* 🩹 12/27 저녁: 처음엔 html{overflow-x:clip} 로 막았는데, 그러면 body 가 따로 스크롤 칸이 돼 머리줄(sticky)이 안 따라와 「올리면 머리줄 다시 나옴」이 죽음 → 뺌. 대신 들어오는 움직임을 옆(16px) 말고 아래(8px)에서 */
    "@keyframes proPg{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" + P + "#main.pg-in{animation-name:proPg!important}" +
    /* ⑦-2 🎲 이익 확률 줄: 큰 % 숫자가 46px 칸보다 넓어 7px 삐져나오던 것(글자 크기 따라 넓어지게) */
    P + ".fp-r{grid-template-columns:104px minmax(0,1fr) minmax(46px,max-content)!important}" +
    /* ⑧ 불러오는 동안 안내문 */
    P + "#main:empty~footer," + P + "#main:has(>.wow-sk)~footer," + P + "#main:has(.loading)~footer{visibility:hidden}" +
    /* ① 어두운 화면 등락 숫자 */
    K + "{--up:#ff7378;--down:#6aa5ff}" +
    K + "#main .up," + K + "#main .u:not(i):not(svg *){color:#ff7378!important}" + K + "#main .dn," + K + "#main .down{color:#6aa5ff!important}" +
    K + ".say-head .up," + K + ".say-head .dn," + K + ".say-cta .up," + K + ".say-cta .dn{color:inherit!important}" +
    K + "#pickbox .pk-r.off{opacity:1!important}" + K + "#pickbox .pk-r.off b," + K + "#pickbox .pk-r.off .pk-s{color:var(--sub)!important}" +
    K + "#pickbox .pk-r.off .pk-p," + K + "#pickbox .pk-r.off .pk-w," + K + "#pickbox .pk-r.off em," + K + "#pickbox .pk-r.off .tk2{color:var(--dim)!important}" +
    K + ".pb-split{color:#ff9259!important}" + K + ".pb-same{color:#5fd07a!important}" + K + ".mk-wk.on b{color:#4fd08a!important}" + K + ".pp-warn{color:#ff8a8e!important}" +
    /* ② 밝은 화면 대비 */
    L + ".pb-split{color:#b93d0c!important}" + L + ".pb-same{color:#1f7a37!important}" + L + ".mk-wk.on b{color:#0f6f3b!important}" +
    L + ".sb-f," + L + ".sb-dc b," + L + ".sb-dc .ez-term{color:#a8530a!important}" + L + ".mk-lab.tt-h{color:#8a5a00!important}" +
    L + ".a104-lg span[style*=opacity]{opacity:1!important}" + L + ".rs-nt{opacity:1!important}" +
    L + "#main .go," + L + "#sheet .go{background:#1b64da!important;border-color:#1b64da!important}" +
    L + "#main [style^='color:#f04452']," + L + "#main [style*=';color:#f04452']{color:#d42a38!important}" + L + "#main [style^='color:#3182f6']," + L + "#main [style*=';color:#3182f6']{color:#1b64da!important}" +
    L + ".ezw-m b{color:#1b64da!important}" +
    K + "#main .go," + K + "#sheet .go," + K + ".mk-ft button," + K + ".wow-alt{background:#2468e0!important;border-color:#2468e0!important}" +
    P + ".bo-one small{opacity:1!important}" + P + ".bo-v b[style*='#d99a06']{color:#2b1d00!important}" +
    P + ".pp-f.lk{opacity:1!important}" + P + ".pp-f.lk>*:not(.pp-lk):not(.pp-warn){opacity:.55}" + P + ".pp-f.lk .pp-lk{color:var(--sub)!important}" +
    /* ②-2 시황 맨 위 카드: 「고객께」 한마디 — 흰 바탕 연파랑 큰 글자(2.6:1) → 본문색 인용 상자 · 「더 보기」는 카드 맨 아래로(위에 빈 띠가 생기던 것) */
    P + ".mk-strip .hero2-t em{display:block;margin:12px 0 0;padding:11px 13px 12px;border-radius:12px;border-left:3px solid #3182f6;background:rgba(49,130,246,.09)!important;color:var(--text)!important;" +
      "font-style:normal;font-size:16.5px!important;line-height:1.5!important;font-weight:700!important;letter-spacing:-.2px;-webkit-box-decoration-break:slice;box-decoration-break:slice;text-wrap:pretty}" +
    P + ".hero2.mk-strip>.clp-btn{order:3;margin:12px 0 0 auto!important}" +
    /* ③ 13곳 타일 */
    L + ".mk-t.edge{outline:1.5px dashed rgba(25,31,40,.5)!important;outline-offset:-1.5px!important}" +
    K + ".mk-t.edge{outline:1.5px dashed rgba(238,241,246,.6)!important;outline-offset:-1.5px!important}" +
    L + ".mk-t small{color:#3a4350!important}" + K + ".mk-t small{color:#c9d0dc!important}" +
    /* ④ 아래 탭 · 칩 줄 끝 흐림 */
    L + "#bnav{background:rgba(255,255,255,.96)!important}" + K + "#bnav{background:rgba(13,17,23,.95)!important}" +
    ".pro-fr{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent)}" +
    ".pro-fl{-webkit-mask-image:linear-gradient(to left,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to left,#000 calc(100% - 28px),transparent)}" +
    ".pro-fl.pro-fr{-webkit-mask-image:linear-gradient(to right,transparent,#000 28px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to right,transparent,#000 28px,#000 calc(100% - 28px),transparent)}" +
    /* ⑤ 보기 설정 */
    P + "#uiset{width:min(336px,calc(100vw - 24px))!important;padding:16px!important;border-radius:20px!important;max-height:calc(100vh - env(safe-area-inset-top,0px) - 150px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;" +
      "box-shadow:0 0 0 200vmax rgba(8,12,20,.34),0 18px 40px -12px rgba(0,0,0,.5)!important}" +
    P + "#uiset>b{font-size:17px;margin-bottom:12px!important}" +
    P + "#uiset .us-r{margin:10px 0!important;flex-wrap:wrap}" + P + "#uiset .us-r>span{font-size:14px!important;white-space:nowrap}" +
    P + "#uiset .us-seg{flex-wrap:nowrap;gap:5px!important}" +
    P + "#uiset .us-seg button{white-space:nowrap!important;min-height:38px;padding:6px 11px!important;font-size:14px!important;border-radius:11px!important;word-break:keep-all}" +
    P + "#uiset .us-r:has(button[data-k=fs]) .us-seg{width:100%}" + P + "#uiset .us-seg button[data-k=fs]{flex:1 1 auto;padding:6px 4px!important}" +
    P + "#uiset .us-go button{min-height:44px}" +
    /* ⑥ 작은 단추 누름 영역 */
    P + "#moodDot:after{content:'';position:absolute;left:-14px;right:-14px;top:-14px;bottom:-14px}" +
    P + ".cz-f," + P + ".clp-btn," + P + ".nt-b," + P + ".mknow-h button," + P + ".pb-qh{position:relative}" +
    P + ".cz-f:after," + P + ".clp-btn:after," + P + ".nt-b:after," + P + ".mknow-h button:after{content:'';position:absolute;left:0;right:0;top:-8px;bottom:-8px}" +
    P + ".pb-qh:after{content:'';position:absolute;left:0;right:0;top:-10px;bottom:-10px}";
  function put(){
    var s = D.getElementById("pro1227css");
    if (!s) { s = D.createElement("style"); s.id = "pro1227css"; s.textContent = css; }
    (D.body || D.head).appendChild(s);            // pro1226 과 같이 — 다른 파일이 나중에 넣는 스타일보다 뒤에
  }
  put(); if (D.readyState !== "complete") window.addEventListener("load", function(){ setTimeout(put, 1300); });

  /* ④ 옆으로 미는 줄 — 끝이 더 있으면 흐리게 (머리줄 작은 탭 · 칩 줄 · 카드 안 옆으로 미는 줄) */
  var KNOWN = "#tabs,.tabs,.seg2,.pb-fc,.mk-ch,.mk-tsc";
  function mark(el){
    var sw = el.scrollWidth, cw = el.clientWidth, x = el.scrollLeft;
    var more = sw > cw + 6, l = more && x > 6, r = more && x < sw - cw - 6;
    if (el.classList.contains("pro-fl") !== l) el.classList.toggle("pro-fl", l);
    if (el.classList.contains("pro-fr") !== r) el.classList.toggle("pro-fr", r);
  }
  function scan(){
    var list;
    try { list = D.querySelectorAll(KNOWN + ",.pro-hs"); } catch(e) { return; }
    for (var i = 0; i < list.length; i++) { var el = list[i]; if (el.clientWidth) mark(el); }
    /* 이름을 모르는 줄: 키가 낮고(90px↓) 옆으로 넘치는 칸만 골라 스타일 확인 — 한 번에 최대 40개 */
    var all = D.querySelectorAll("#main div,#main nav,#main ul"), n = 0;
    for (var j = 0; j < all.length && n < 40; j++) {
      var e2 = all[j]; if (e2.classList.contains("pro-hs") || e2.clientHeight > 90 || e2.clientHeight < 20 || e2.scrollWidth <= e2.clientWidth + 6) continue;
      var ox = getComputedStyle(e2).overflowX; if (ox !== "auto" && ox !== "scroll") continue;
      n++; e2.classList.add("pro-hs"); mark(e2);
    }
  }
  var st = 0, lastScan = 0;
  function later(){ if (st) return; var wait = Math.max(350, 1400 - (Date.now() - lastScan)); st = setTimeout(function(){ st = 0; lastScan = Date.now(); try { scan(); } catch(e) {} }, wait); }
  D.addEventListener("scroll", function(e){ var t = e.target; if (t && t.nodeType === 1 && (t.classList.contains("pro-hs") || (t.matches && t.matches(KNOWN)))) mark(t); }, {passive: true, capture: true});
  window.addEventListener("resize", later, {passive: true});
  window.addEventListener("hashchange", later);
  function boot(){
    later();
    try { new MutationObserver(later).observe(D.getElementById("main") || D.body, {childList: true, subtree: true}); } catch(e) {}
    var tb = D.getElementById("tabs"); if (tb) try { new MutationObserver(later).observe(tb, {childList: true}); } catch(e) {}
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
;
__bk(117);
/* ======== wow1227.js ======== */
/* CH Investing — 🌌 12/27 첫 화면 그래픽 (사용자 「뭐 확 좋아진 게 없어 뵈는데 · 우와 소리 나오게 업그레이드 해」)
   글·숫자·판정은 한 글자도 안 바꿈 — 🏠 오늘 맨 위를 「그림」으로. 지우려면 index.html 📦list 에서 이 줄만 빼면 원래대로 (주소 뒤 ?nopro=1 로도 꺼짐).
   ① 오늘 판정 카드: 밋밋한 남색 판 → 움직이는 밤하늘(오로라 빛 · 판정 색 따라: 지키기 남보라 · 늘리기 초록 · 줄이기 자주) · 이모지 날씨 → 움직이는 그림(해 빛살·구름·빗방울)
   ② 「다시 사는 선까지 몇 %」를 그림 한 줄로: 카드가 말한 문장(「50일선 …까지 1.0%」)에서 숫자를 그대로 읽어 지금 자리 ●와 선 ┃ 를 그림 — 새 숫자는 만들지 않음(문장을 못 읽으면 안 그림)
   ③ 코스피·코스닥 칸: 최근 30거래일 종가 흐름 선(archive/mb/market/history.csv · 시황 저장소가 매일 쌓는 종가) — 그려지며 나타남
   ④ 등락 % 숫자가 0에서 올라오며 멈춤(처음 한 번) · 카드가 차례로 떠오름(처음 한 번)
   ⑤ 아래 탭: 지금 탭 아이콘 뒤 알약 모양 표시
   2회차(사용자 「지금부터 넓혀」) ⑥ 🌐 시장 맨 위 카드: 새벽 바다색 장면 + 오른 곳·내린 곳 비율 띠(칩 숫자 그대로) ⑦ 🛍 상품 숫자 칸: 첫 칸 장면·큰 숫자·올라오는 숫자 ⑧ 📝 제안서: 「고객이 이렇게 물으면」 보라 띠 · 단계 표시
   3회차(사용자 「넓히고 디자인 두배 더 좋게」) ⑨ 바탕 빛 번짐·상표·위 탭 ⑩ 카드 한 벌(둥글기 22·깊은 그림자) ⑪ 13곳 타일 광택 ⑫ 주문서 단추·입구 아이콘 ⑬ 시황 맨 위 저녁 장면 ⑭ 시장 흐름 묶음 아이콘 ⑮ 종목 머리 띠 ⑯ 연구실·메뉴 찾기 ⑰ 색 단추 한 벌
   4회차(사용자 「남은 것들도 다 진행해」) ⑱ 파란 큰 단추 한 벌 ⑲ 수급 숫자 칸 ⑳ 세무계산기·배당비교 ㉑ 찾기·설명·전체 화면 창 ㉒ 입력칸 ㉓ 떠 있는 뒤로·접기 단추 유리
   5회차(사용자 「전체적인 디자인, 레이아웃도 고퀄리티로」) ㉔ 오늘·시장·종목 여백을 나머지 화면 값으로 ㉕ 주문서 큰 한마디·담는 곳/쉬는 곳 칩·보내기 단추 가로 가득 ㉖ 종목 줄 여백
   6회차(사용자 「…다른 투자 어플들보다 몇 배 더 좋게」) ㉗ 읽은 만큼 선 ㉘ 칩 단추 40px·누름 반응 ㉙ 시장 한 장 창 손잡이·아래로 밀어 닫기 ㉚ 새 돈이면 펼친 칸 ㉛ 옆으로 밀어 옆 탭
   7회차(사용자 「네 추천대로」) ㉜ 화면이 자리 잡을 때까지 본문을 가렸다 한 번에 보여 줌(탭 옮길 때 최대 0.4초 · 처음 열 때 최대 2초)
   움직임 줄이기(prefers-reduced-motion) 켜진 기기에서는 전부 멈춘 그림. */
(function(){
  "use strict";
  var D = document, H = D.documentElement, W = window;
  if (/[?&]embed=1/.test(location.search) || /[?&]nopro=1/.test(location.search)) return;
  try { if (localStorage.getItem("pro_off") === "1" || localStorage.getItem("wow_off") === "1") return; } catch(e) {}
  H.setAttribute("data-wv", "1");
  var CALM = false; try { CALM = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e) {}
  var P = "html[data-wv] ", L = "html[data-wv][data-ui=light] ", K = "html[data-wv][data-ui=dark] ";
  var css =
    /* ① 판정 카드 */
    P + ".say-head.ez{position:relative;overflow:hidden;isolation:isolate;border-radius:26px!important;padding:20px 18px 16px!important;" +
      "background:linear-gradient(150deg,#0a1230 0%,#14205a 52%,#2a2f8f 100%)!important;" +
      "box-shadow:0 22px 44px -22px rgba(30,40,140,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez.w-up{background:linear-gradient(150deg,#04221b 0%,#0a4f3e 52%,#0f7f5c 100%)!important;box-shadow:0 22px 44px -22px rgba(10,110,80,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez.w-down{background:linear-gradient(150deg,#260914 0%,#571230 52%,#8a1c3c 100%)!important;box-shadow:0 22px 44px -22px rgba(130,25,60,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez>*:not(.wv-bg){position:relative;z-index:1}" +
    ".wv-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit}" +
    ".wv-bg i{position:absolute;border-radius:50%;filter:blur(34px);opacity:.75;will-change:transform}" +
    ".wv-bg i.a{width:210px;height:210px;right:-60px;top:-90px;background:#5b7cff;animation:wvA 13s ease-in-out infinite alternate}" +
    ".wv-bg i.b{width:180px;height:180px;left:-70px;bottom:-110px;background:#b06bff;opacity:.5;animation:wvB 17s ease-in-out infinite alternate}" +
    ".wv-bg i.c{width:110px;height:110px;left:38%;top:30%;background:#39d0ff;opacity:.22;animation:wvA 21s ease-in-out infinite alternate-reverse}" +
    ".w-up .wv-bg i.a{background:#3ee08f}.w-up .wv-bg i.b{background:#ffe066;opacity:.35}.w-up .wv-bg i.c{background:#7dffcf}" +
    ".w-down .wv-bg i.a{background:#ff5a7a}.w-down .wv-bg i.b{background:#ff9d4d;opacity:.35}.w-down .wv-bg i.c{background:#ff7ab8}" +
    ".wv-bg u{position:absolute;inset:0;text-decoration:none;opacity:.5;background-image:radial-gradient(rgba(255,255,255,.9) 0.7px,transparent 1.1px);background-size:46px 38px;background-position:7px 11px;" +
      "-webkit-mask-image:linear-gradient(to bottom,#000,transparent 70%);mask-image:linear-gradient(to bottom,#000,transparent 70%)}" +
    "@keyframes wvA{0%{transform:translate(0,0) scale(1)}100%{transform:translate(-46px,38px) scale(1.25)}}" +
    "@keyframes wvB{0%{transform:translate(0,0) scale(1)}100%{transform:translate(60px,-34px) scale(1.2)}}" +
    P + ".say-head.ez .ez-hd{gap:14px;align-items:center;margin-bottom:14px}" +
    P + ".say-head.ez .say-h1{font-size:21.5px!important;line-height:1.3!important;font-weight:900;letter-spacing:-.5px;text-wrap:balance;text-shadow:0 1px 12px rgba(0,0,20,.35)}" +
    P + ".say-head.ez .ez-h2{margin-top:6px;font-size:16px;line-height:1.42;letter-spacing:-.2px;text-wrap:pretty}" +
    /* 🩹 12/27 저녁 종합 검사: 날씨 그림을 SVG 안에서 움직였더니 가만히 둬도 1초에 60번 화면 계산(LayoutCount 15초 900회 · 일 1.2초 — 끄면 0.12초) → 그림은 그대로 두고 「겹친 HTML 조각」을 통째로 움직이게(계산 없이 합성만) · 깜빡이는 점도 그림자 대신 고리 조각 · 단추 빛 지나가기는 뺌 · 화면 밖이면 멈춤 */
    P + ".say-head.ez .ez-ic[data-wvi]{font-size:0;width:64px;height:64px;flex:0 0 64px;display:block;position:relative;filter:drop-shadow(0 6px 14px rgba(0,0,30,.35))}" +
    ".wv-l{position:absolute;display:block;will-change:transform}.wv-l svg{display:block;width:100%;height:100%;overflow:visible}" +
    ".wv-sun{left:0;top:0;width:64px;height:64px;animation:wvSpin 26s linear infinite}" + ".wv-sun.sm{left:-3px;top:-5px;width:46px;height:46px}" +
    ".wv-cld{left:10px;top:24px;width:52px;height:36px;animation:wvDrift 6.5s ease-in-out infinite alternate}" + ".wv-cld.hi{left:6px;top:6px}" +
    ".wv-dr{width:3.5px;height:10px;border-radius:3px;background:#8fd0ff;top:42px;animation:wvRain 1.25s linear infinite;opacity:0}.wv-dr.d1{left:20px}.wv-dr.d2{left:32px;animation-delay:.42s}.wv-dr.d3{left:44px;animation-delay:.84s}" +
    "@keyframes wvSpin{to{transform:rotate(360deg)}}" +
    "@keyframes wvDrift{0%{transform:translateX(-2.5px)}100%{transform:translateX(3px)}}" +
    "@keyframes wvRain{0%{transform:translate(0,-3px) rotate(14deg);opacity:0}25%{opacity:1}100%{transform:translate(-3px,13px) rotate(14deg);opacity:0}}" +
    ".wv-off .wv-bg i,.wv-off .wv-l,.wv-off .wv-gm:after,.wv-off~* .wv-end:after{animation-play-state:paused!important}" +
    P + ".say-head.ez .say-bd{gap:9px;margin-top:2px}" +
    P + ".say-head.ez .say-bd b{font-size:13.5px!important;padding:5px 13px!important;box-shadow:0 4px 14px -4px rgba(0,0,0,.5)}" +
    P + ".say-head.ez .say-bd span{font-size:13px!important;color:rgba(226,232,255,.82)!important}" +
    /* ② 선까지 거리 그림 */
    ".wv-g{position:relative;margin:2px 2px 16px;height:46px}" +
    ".wv-gt{position:absolute;left:0;right:0;top:20px;height:8px;border-radius:99px;background:rgba(255,255,255,.14);box-shadow:0 1px 0 rgba(0,0,0,.25) inset}" +
    ".wv-gf{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,rgba(255,255,255,.08),#ffe27a);width:0;transition:width 1.1s cubic-bezier(.2,.8,.2,1) .25s}" +
    ".wv-g.over .wv-gf{background:linear-gradient(90deg,rgba(255,255,255,.08),#7dffb0)}" +
    ".wv-gl{position:absolute;top:-7px;bottom:-7px;width:2px;margin-left:-1px;border-radius:2px;background:#fff;box-shadow:0 0 10px rgba(255,255,255,.8)}" +
    ".wv-gm{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#ffe27a;border:3px solid #fff;left:0;transition:left 1.1s cubic-bezier(.2,.8,.2,1) .25s}" +
    ".wv-gm:after{content:'';position:absolute;left:-3px;top:-3px;right:-3px;bottom:-3px;border-radius:50%;border:2px solid #ffe27a;will-change:transform,opacity;animation:wvRing 2s ease-out infinite}" +
    ".wv-g.over .wv-gm{background:#7dffb0}.wv-g.over .wv-gm:after{border-color:#7dffb0}" +
    "@keyframes wvRing{0%{transform:scale(.7);opacity:.85}100%{transform:scale(2.3);opacity:0}}" +
    ".wv-gx{position:absolute;font-size:12px;line-height:1;font-weight:800;white-space:nowrap;color:#fff;letter-spacing:-.2px}" +
    ".wv-gx.now{top:0;transform:translateX(-50%);color:#ffe9a3;left:0;transition:left 1.1s cubic-bezier(.2,.8,.2,1) .25s}.wv-g.over .wv-gx.now{color:#b7ffd2}" +
    ".wv-gx.ln{bottom:-2px;transform:translateX(-50%);color:rgba(255,255,255,.92)}" +
    /* ③ 지수 칸 흐름 선 */
    P + ".say-ts{gap:12px!important}" +
    P + ".say-ts>div.wv-t{position:relative;overflow:hidden;padding:13px 15px 0!important;border-radius:20px!important;min-height:124px}" +
    P + ".say-ts>div.wv-t small{font-size:13px!important;font-weight:700}" +
    P + ".say-ts>div.wv-t p{margin-top:3px!important}" + P + ".say-ts>div.wv-t b{font-size:clamp(22px,7vw,27px)!important;letter-spacing:-.6px}" +
    P + ".say-ts>div.wv-t em{font-size:14px!important}" +
    ".wv-sp{display:block;width:calc(100% + 30px);height:46px;margin:6px -15px 26px}" +
    ".wv-sp .ln{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;opacity:0;animation:wvFade .7s ease .15s forwards}" +   /* 12/27: 「선 그리기」 효과(pathLength + non-scaling-stroke)는 아이폰 사파리에서 선이 3분의 2쯤에서 끊긴 채 남아(사용자 화면) 서서히 나타나기로 바꿈 */
    ".wv-sp .l2{fill:none;stroke:var(--sub);stroke-width:1.4;stroke-dasharray:3 3;vector-effect:non-scaling-stroke;opacity:.6}" +
    ".wv-cap u{display:inline-block;width:14px;height:0;border-top:1.5px dashed var(--sub);vertical-align:middle;margin-right:3px;text-decoration:none}" +
    ".wv-sp .ar{opacity:0;animation:wvFade .8s ease 1s forwards}" +
    "@keyframes wvDraw{to{stroke-dashoffset:0}}@keyframes wvFade{to{opacity:1}}" +
    ".wv-cap{position:absolute;left:15px;right:10px;bottom:6px;z-index:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;font-style:normal;font-size:11.5px;font-weight:700;color:var(--sub);letter-spacing:-.2px;opacity:.85}" +
    ".wv-end{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;opacity:0;animation:wvFade .4s ease 1.4s forwards}" +
    ".wv-end:after{content:'';position:absolute;left:-2px;top:-2px;right:-2px;bottom:-2px;border-radius:50%;border:2px solid var(--wvc);will-change:transform,opacity;animation:wvRing 2.4s ease-out 1.6s infinite;opacity:0}" +
    /* ④ 차례로 떠오름(처음 한 번) */
    "@keyframes wvUp{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}" +
    "html.wv-first #sayhero>.say-ts{animation:wvUp .5s cubic-bezier(.2,.8,.2,1) .02s both}" +
    "html.wv-first #sayhero>.say-head{animation:wvUp .55s cubic-bezier(.2,.8,.2,1) .10s both}" +
    "html.wv-first #sayhero>.pb3{animation:wvUp .55s cubic-bezier(.2,.8,.2,1) .20s both}" +
    /* ④-2 「이 화면 고객에게 한 장」 단추 — 빛이 지나가는 그라데이션 */
    P + "#sayhero>.say-cta{background-image:linear-gradient(110deg,#2563eb 0%,#4f46e5 38%,#7c6cff 50%,#4f46e5 62%,#2563eb 100%)!important;background-size:240% 100%!important;background-position:100% 0;border-color:transparent!important;color:#fff!important;" +
      "box-shadow:0 14px 26px -14px rgba(79,70,229,.9)!important}" +
    /* ⑥ 🌐 시장 맨 위 카드 — 새벽 바다색 장면 */
    P + "#mk24 .mk-card.mk-top{position:relative;overflow:hidden;isolation:isolate;border:0!important;border-radius:26px!important;padding:20px 18px 14px!important;color:#fff!important;" +
      "background:linear-gradient(155deg,#041c2c 0%,#0a4466 50%,#1668a8 100%)!important;box-shadow:0 22px 44px -22px rgba(12,80,140,.8),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + "#mk24 .mk-top>*:not(.wv-bg){position:relative;z-index:1}" +
    P + "#mk24 .mk-top .wv-bg i.a{background:#2fd6c4}" + P + "#mk24 .mk-top .wv-bg i.b{background:#5a8cff;opacity:.55}" + P + "#mk24 .mk-top .wv-bg i.c{background:#ffd37a;opacity:.18}" +
    P + "#mk24 .mk-top .mk-when{color:rgba(220,236,255,.78)!important;font-size:13px}" +
    P + "#mk24 .mk-top .mk-h1{color:#fff!important;font-size:21.5px!important;line-height:1.34!important;letter-spacing:-.5px;text-wrap:balance;text-shadow:0 1px 12px rgba(0,10,30,.4)}" +
    P + "#mk24 .mk-top .mk-h2{color:#ffe9a3!important;font-size:15px!important;font-weight:700;margin-top:8px!important;text-wrap:pretty}" +
    P + "#mk24 .mk-top .mk-ch{gap:7px!important;margin:10px 0 12px!important}" +
    P + "#mk24 .mk-top .mk-ch span{background:rgba(255,255,255,.12)!important;color:rgba(232,242,255,.9)!important;border-radius:14px!important;padding:9px 4px 8px!important;font-size:12.5px!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
    P + "#mk24 .mk-top .mk-ch span b{color:#fff!important;font-size:23px!important;line-height:1.15;letter-spacing:-.5px}" +
    P + "#mk24 .mk-top .mk-ch span.up b{color:#ff9aa2!important}" + P + "#mk24 .mk-top .mk-ch span.dn b{color:#9cc8ff!important}" + P + "#mk24 .mk-top .mk-ch span.hot b{color:#ffd37a!important}" +
    P + "#mk24 .mk-top .mk-ch span.hot{background:rgba(255,190,90,.18)!important}" +
    P + "#mk24 .mk-top .mk-rl{border-top-color:rgba(255,255,255,.14)!important;padding-top:12px!important}" +
    P + "#mk24 .mk-top .mk-rs em{color:#fff!important;font-size:13px}" + P + "#mk24 .mk-top .mk-rs small{color:rgba(220,236,255,.7)!important}" + P + "#mk24 .mk-top .mk-ra{color:rgba(220,236,255,.5)!important}" +
    P + "#mk24 .mk-top .mk-rs b{font-size:14px}" + P + "#mk24 .mk-top .mk-rs b.up{color:#ff9aa2!important}" + P + "#mk24 .mk-top .mk-rs b.dn{color:#9cc8ff!important}" + P + "#mk24 .mk-top .mk-rs b i{color:rgba(220,236,255,.7)!important}" +
    P + "#mk24 .mk-top .mk-rs.on{background:rgba(80,230,150,.18)!important}" + P + "#mk24 .mk-top .mk-rs.on small{color:#8ff0b8!important}" +
    ".wv-br{display:flex;gap:3px;height:10px;margin:14px 0 0;border-radius:99px;overflow:hidden}" +
    ".wv-br i{display:block;height:100%;flex:0 0 0;border-radius:3px;transition:flex-basis 1.1s cubic-bezier(.2,.8,.2,1) .2s}" +
    ".wv-br i.u{background:linear-gradient(90deg,#ff6b78,#ff9aa2)}.wv-br i.d{background:linear-gradient(90deg,#6aa5ff,#9cc8ff)}.wv-br i.z{background:rgba(255,255,255,.25)}" +
    /* ⑦ 🛍 상품 숫자 칸 — 첫 칸은 장면, 나머지는 색 띠 */
    P + ".mg-kv{gap:10px!important}" +
    P + ".mg-kv>div{position:relative;overflow:hidden;border-radius:20px!important;padding:14px 14px 13px!important}" +
    P + ".mg-kv>div b{display:block;margin:2px 0 3px;line-height:1.3}" + P + ".mg-kv>div b.wv-n{font-size:25px!important;letter-spacing:-.7px;line-height:1.25}" +
    P + ".mg-kv>div small{font-size:13px!important;font-weight:700}" +
    P + ".mg-kv>div:before{content:'';position:absolute;right:-34px;top:-34px;width:96px;height:96px;border-radius:50%;background:var(--wvk,#3182f6);opacity:.13;pointer-events:none}" +
    P + ".mg-kv>div:nth-child(2){--wvk:#12b886}" + P + ".mg-kv>div:nth-child(3){--wvk:#7c5cff}" + P + ".mg-kv>div:nth-child(4){--wvk:#f59f00}" +
    P + ".mg-kv>div:first-child{border-color:transparent!important;color:#fff;background:radial-gradient(120px 90px at 100% 0%,rgba(120,150,255,.75),transparent 70%),radial-gradient(140px 110px at 0% 110%,rgba(176,107,255,.5),transparent 70%),linear-gradient(150deg,#0a1230,#1a2670 70%,#2a2f8f)!important;" +
      "box-shadow:0 18px 34px -20px rgba(30,40,140,.85),0 0 0 1px rgba(255,255,255,.08) inset!important}" +
    P + ".mg-kv>div:first-child:before{display:none}" +
    P + ".mg-kv>div:first-child small{color:rgba(226,232,255,.85)!important}" + P + ".mg-kv>div:first-child em{color:rgba(226,232,255,.72)!important}" +
    P + "#main .mg-kv>div:first-child b," + P + "#main .mg-kv>div:first-child b.up," + P + "#main .mg-kv>div:first-child b.dn," + P + "#main .mg-kv>div:first-child b.down{color:#ffe27a!important;text-shadow:0 2px 14px rgba(255,226,122,.35)}" +
    P + ".mg-kv>div:first-child .ez-term{color:inherit!important}" +
    /* ⑧ 📝 제안서 — 「고객이 이렇게 물으면」 띠 · 단계 표시 */
    P + "#qaprop.qa-prop{position:relative;overflow:hidden;border:0!important;border-radius:22px!important;padding:16px 44px 16px 18px!important;color:#fff!important;font-size:17px!important;font-weight:800!important;line-height:1.35;" +
      "background:radial-gradient(150px 100px at 100% 0%,rgba(255,255,255,.28),transparent 70%),linear-gradient(120deg,#4f46e5 0%,#7c3aed 55%,#c026d3 100%)!important;box-shadow:0 18px 32px -18px rgba(124,58,237,.9)!important}" +
    P + "#qaprop.qa-prop small{display:block;margin-top:4px;color:rgba(255,255,255,.86)!important;font-size:13.5px!important;font-weight:600}" +
    P + "#qaprop.qa-prop:after{content:'›';position:absolute;right:16px;top:50%;transform:translateY(-54%);font-size:26px;font-weight:400;color:rgba(255,255,255,.9)}" +
    P + ".ezw-s{gap:7px!important}" +
    P + ".ezw-s button span{white-space:nowrap;letter-spacing:-.4px}" + P + ".ezw-s button{border-radius:16px!important;padding:9px 1px 8px!important;font-size:12.5px!important;transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease}" +
    P + ".ezw-s button b{width:26px!important;height:26px!important;font-size:14px!important}" +
    P + ".ezw-s button.on{border-color:transparent!important;color:#fff!important;background:linear-gradient(135deg,#2563eb,#6d5cff)!important;box-shadow:0 12px 22px -12px rgba(79,70,229,.95)!important;transform:translateY(-2px)}" +
    P + ".ezw-s button.on b{background:#fff!important;color:#2f55e6!important}" +
    P + ".ezw-s button.ok{border-color:rgba(46,204,113,.5)!important}" +
    "@media (prefers-reduced-motion:reduce){.wv-br i{transition:none!important}}" +
    /* ───────── 3회차(사용자 「넓히고 디자인 두배 더 좋게」) — 앱 전체 한 벌 ───────── */
    /* ⑨ 바탕: 맨 위에 옅은 빛 번짐 · 머리줄 상표 그라데이션 · 위 작은 탭 */
    L + "body{background-image:radial-gradient(820px 360px at 8% -90px,rgba(99,102,241,.20),transparent 70%),radial-gradient(640px 320px at 105% -60px,rgba(56,189,248,.18),transparent 70%)!important;background-repeat:no-repeat!important}" +
    K + "body{background-image:radial-gradient(820px 380px at 8% -90px,rgba(99,102,241,.34),transparent 70%),radial-gradient(640px 340px at 105% -60px,rgba(34,211,238,.16),transparent 70%)!important;background-repeat:no-repeat!important}" +
    L + "header{background:rgba(244,246,252,.72)!important}" +
    L + "header .brand{background:linear-gradient(90deg,#0f172a 30%,#4338ca);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    K + "header .brand{background:linear-gradient(90deg,#ffffff 30%,#a5b4fc);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    P + ".tabs .tab{border-radius:999px!important;font-weight:700;transition:background-color .2s ease,color .2s ease,box-shadow .2s ease,transform .12s ease}" +
    P + "header .tabs.sub .tab.on," + P + ".tabs .tab.on{background:linear-gradient(135deg,#1e2a78,#4f46e5 70%,#7c6cff)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 18px -10px rgba(79,70,229,.9)!important}" +
    P + "#main .hero h1{font-size:27px!important;font-weight:900!important;letter-spacing:-.8px}" +
    /* ⑩ 카드 한 벌 — 더 둥글게 · 깊이 있는 그림자 · 제목 또렷하게 */
    L + "{--pro-sh:0 1px 1px rgba(20,28,60,.03),0 14px 32px -16px rgba(40,50,120,.22);--pro-sh2:0 2px 3px rgba(20,28,60,.05),0 22px 44px -18px rgba(40,50,120,.34)}" +
    P + "#main .card:not(.mn-c)," + P + ".mk-card:not(.mk-why):not(.mk-top)," + P + ".say-sh," + P + "#saylist," + P + "#hpgo," + P + ".pb3>.pb-c," + P + ".pb3>.pb-fold," + P + ".ez-open," + P + "#msbar," + P + "#pickbox," + P + "#mnbox>section.mn-c{border-radius:22px!important}" +
    K + "#main .card:not(.mn-c)," + K + ".mk-card:not(.mk-top)," + K + "#hpgo," + K + ".pb3>.pb-c," + K + ".pb3>.pb-fold," + K + "#saylist," + K + "#pickbox," + K + "#msbar{border-color:rgba(255,255,255,.07)!important;box-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 18px 36px -24px rgba(0,0,0,.8)!important;background-image:linear-gradient(180deg,rgba(255,255,255,.025),rgba(255,255,255,0) 120px)}" +
    P + "#main .card>h3," + P + "#main h3.tt-h," + P + ".mk-card>.mk-hd b," + P + ".mk-card h3{letter-spacing:-.4px;font-weight:900}" +
    /* ⑪ 13곳 타일 — 유리 광택 · 깊이 */
    L + ".mk-t{background-image:linear-gradient(160deg,rgba(255,255,255,.34),rgba(255,255,255,0) 55%)!important;box-shadow:0 0 0 1px rgba(255,255,255,.55) inset,0 12px 20px -14px rgba(30,40,90,.45)!important;border-radius:18px!important}" +
    K + ".mk-t{background-image:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,0) 58%)!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 12px 20px -14px rgba(0,0,0,.8)!important;border-radius:18px!important}" +
    /* 🩹 종합 검사: 「선에 걸친 곳」 타일 깜빡임이 테두리 색을 1초에 60번 다시 칠함(시장 탭 가만히 15초에 계산 900번) → 같은 깜빡임을 겹친 조각의 투명도로(합성만) */
    P + ".mk-t.edge{animation:none!important;outline:0!important;position:relative}" +
    L + ".mk-t.edge:after{border:1.5px dashed rgba(25,31,40,.62)}" + K + ".mk-t.edge:after{border:1.5px dashed rgba(238,241,246,.7)}" +
    P + ".mk-t.edge:after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;border-radius:inherit;pointer-events:none;will-change:opacity;animation:wvBlink 1.8s ease-in-out infinite}" +
    "@keyframes wvBlink{0%,100%{opacity:1}50%{opacity:.3}}" +
    "@media (prefers-reduced-motion:reduce){" + P + ".mk-t.edge:after{animation:none}}" +
    P + ".mk-t b{letter-spacing:-.6px}" + P + ".mk-t:active{transform:scale(.97)}" + P + ".mk-t{transition:transform .14s ease}" +
    /* ⑫ 🏠 오늘의 주문서 — 제목·단추 */
        P + ".pb-or>.pb-hd b{font-size:18.5px!important;letter-spacing:-.4px}" +
    P + ".pb-or .pb-tg{gap:10px!important}" +
    P + ".pb-or .pb-tg button{border-radius:16px!important;min-height:50px;font-weight:800!important;transition:transform .12s ease,box-shadow .2s ease}" +
    P + ".pb-or .pb-tg button:first-child{background:linear-gradient(135deg,#2563eb,#6d5cff)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important}" +
    P + "#hpgo button .hg-i{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center;border-radius:14px;font-size:22px!important;background:linear-gradient(135deg,rgba(56,189,248,.22),rgba(99,102,241,.22))}" +
    P + "#hpgo button:nth-child(2) .hg-i{background:linear-gradient(135deg,rgba(52,211,153,.24),rgba(250,204,21,.22))}" +
    /* ⑬ 🌐 시황 맨 위 카드 — 보랏빛 저녁 장면 */
    P + ".hero2.mk-strip{position:relative;overflow:hidden;border:0!important;border-radius:26px!important;padding:20px 18px 16px!important;color:#fff!important;" +
      "background:radial-gradient(240px 170px at 100% 0%,rgba(255,150,210,.42),transparent 70%),radial-gradient(260px 200px at 0% 110%,rgba(110,120,255,.5),transparent 70%),linear-gradient(150deg,#170a33 0%,#3a1870 55%,#6d2aa3 100%)!important;" +
      "box-shadow:0 22px 44px -22px rgba(90,40,160,.85),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".mk-strip .hero2-t," + P + ".mk-strip .hero2-t b," + P + ".mk-strip .hero2-t .ez-term{color:#fff!important}" +
    P + ".mk-strip .hero2-t{letter-spacing:-.5px!important;text-shadow:0 1px 12px rgba(10,0,30,.4)}" +
    P + ".mk-strip .hero2-t .ez-term{text-decoration-color:rgba(255,255,255,.55)!important;border-bottom-color:rgba(255,255,255,.55)!important}" +
    P + ".mk-strip .hero2-t em{background:rgba(255,255,255,.13)!important;border-left-color:#ffe27a!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset}" +
    P + ".mk-strip .hero2-k," + P + ".mk-strip .hero2-k span{color:rgba(232,224,255,.78)!important}" +
    P + ".hero2.mk-strip>.clp-btn{background:rgba(255,255,255,.14)!important;border-color:rgba(255,255,255,.2)!important;color:#fff!important}" +
    /* ⑭ 🧭 시장 흐름 — 묶음 머리 아이콘 */
    P + ".cg-h .cg-i{width:50px!important;height:50px!important;flex:0 0 50px;display:flex!important;align-items:center;justify-content:center;border-radius:17px!important;font-size:25px!important;border:0!important;" +
      "background:linear-gradient(135deg,#ffd76a,#ff9f43)!important;box-shadow:0 14px 22px -14px rgba(255,159,67,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-h~.cg-h .cg-i{background:linear-gradient(135deg,#5eead4,#22a6f2)!important;box-shadow:0 14px 22px -14px rgba(34,166,242,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-h~.cg-h~.cg-h .cg-i{background:linear-gradient(135deg,#a5b4fc,#7c3aed)!important;box-shadow:0 14px 22px -14px rgba(124,58,237,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-chip{border-radius:999px!important;font-weight:700}" + L + ".cg-chip{box-shadow:0 8px 16px -12px rgba(40,50,120,.45)}" +
    /* ⑮ 🔍 종목 — 「오늘 눈여겨볼 종목」 머리 띠 */
    P + "#pickbox{padding-top:10px!important}" +
    P + "#pickbox>.pk-h{position:relative;overflow:hidden;border:0!important;border-radius:18px!important;padding:15px 16px!important;margin:0 0 6px!important;color:#fff!important;" +
      "background:radial-gradient(170px 110px at 100% 0%,rgba(190,255,170,.4),transparent 70%),linear-gradient(120deg,#06281f 0%,#0b5a45 55%,#12936a 100%)!important;box-shadow:0 16px 28px -18px rgba(12,120,90,.95)!important}" +
    P + "#pickbox>.pk-h{flex-wrap:wrap;row-gap:4px}" + P + "#pickbox>.pk-h b{flex:1 1 100%;white-space:nowrap;color:#fff!important;font-size:17.5px!important;letter-spacing:-.4px}" + P + "#pickbox>.pk-h span{text-align:left!important;color:rgba(230,255,244,.88)!important}" + P + "#pickbox>.pk-h i{color:#fff!important}" +
    P + "#pickbox .pk-r{border-radius:16px!important}" +
    /* ⑯ 🔬 연구실 · 메뉴 찾기 */
    P + "#msbar{border:0!important;background-image:linear-gradient(var(--panel),var(--panel)),linear-gradient(120deg,#60a5fa,#a78bfa,#f472b6)!important;background-origin:border-box!important;background-clip:padding-box,border-box!important;border:1.5px solid transparent!important}" +
    P + ".hub-c .hub-h{font-size:17px!important;font-weight:900!important;letter-spacing:-.4px}" +
    P + ".hub-c .hub-l button{border-radius:14px;transition:background-color .15s ease}" + P + ".hub-c .hub-l button:active{background:var(--panel2)}" +
    /* ⑰ 색 단추 한 벌 */
    P + "#main .go," + P + "#sheet .go," + P + ".mk-ft button," + P + ".bo-one{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important}" +
    /* ───────── 4회차(사용자 「남은 것들도 다 진행해」) ───────── */
    /* ⑱ 파란 큰 단추는 어디서든 같은 그라데이션(진단하기·생일 넣기·그동안 시황 보기 … — 색으로 찾아 표시) */
    P + ".wv-pri{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important;border-radius:16px!important}" +
    /* ⑲ 🧲 수급 */
    P + ".fl-mk .fl-say{font-size:17px!important;font-weight:800!important;line-height:1.45;letter-spacing:-.3px}" +
    P + ".fl-m3{gap:9px!important}" + P + ".fl-m3 .fl-m{border-radius:16px!important;padding:11px 6px 10px!important;border:0!important}" +
    P + ".fl-m3 .fl-m b{font-size:clamp(15px,4.7vw,19px)!important;letter-spacing:-.7px;white-space:nowrap}" +
    P + ".fl-m3 .fl-m:has(b.up){background:linear-gradient(180deg,rgba(240,68,82,.13),rgba(240,68,82,.05))!important}" +
    P + ".fl-m3 .fl-m:has(b.dn){background:linear-gradient(180deg,rgba(49,130,246,.14),rgba(49,130,246,.05))!important}" +
    /* ⑳ 🧾 세무계산기 · 💰 배당비교 */
    P + ".tx-pick{gap:10px!important}" + P + ".tx-pick button{border-radius:20px!important;padding:14px 13px 13px!important;transition:transform .12s ease,box-shadow .2s ease}" +
    L + ".tx-pick button{box-shadow:0 12px 22px -16px rgba(40,50,120,.4)}" +
    P + ".tx-pick button>span:first-child{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:15px;font-size:24px;margin-bottom:8px;background:linear-gradient(135deg,rgba(255,120,120,.28),rgba(255,190,90,.28))}" +
    P + ".tx-pick button:nth-child(2)>span:first-child{background:linear-gradient(135deg,rgba(96,165,250,.3),rgba(129,140,248,.3))}" +
    P + ".tx-pick button:nth-child(3)>span:first-child{background:linear-gradient(135deg,rgba(45,212,191,.3),rgba(56,189,248,.3))}" +
    P + ".tx-pick button:nth-child(4)>span:first-child{background:linear-gradient(135deg,rgba(250,204,21,.32),rgba(251,146,60,.28))}" +
    P + ".tx-pick button:nth-child(5)>span:first-child{background:linear-gradient(135deg,rgba(74,222,128,.3),rgba(34,197,94,.22))}" +
    P + ".tx-pick button:nth-child(6)>span:first-child{background:linear-gradient(135deg,rgba(192,132,252,.32),rgba(244,114,182,.28))}" +
    P + ".tx-pick button b{font-size:17px!important;letter-spacing:-.4px}" +
    P + ".dv-ns{gap:8px!important}" + P + ".dv-ns button{border-radius:14px!important;min-height:48px;font-weight:800!important;font-size:16.5px!important}" +
    P + ".dv-ex button{border-radius:18px!important;padding:13px 14px!important}" + L + ".dv-ex button{box-shadow:0 10px 20px -16px rgba(40,50,120,.4)}" +
    /* ㉑ 찾기 창 · 조이 설명 창 · 전체 화면 창 */
    P + "#gsq," + P + "#gdq{-webkit-backdrop-filter:blur(10px) saturate(140%);backdrop-filter:blur(10px) saturate(140%)}" +
    P + "#gsq .gs-box{border-radius:26px!important;box-shadow:0 30px 60px -20px rgba(0,0,20,.6)!important;border-color:transparent!important}" +
    P + "#gdq .gd-sh{border-radius:28px 28px 0 0!important;box-shadow:0 -20px 50px -20px rgba(0,0,20,.5)!important}" +
    P + "#sheet .sh-top b{font-size:18px!important;font-weight:900;letter-spacing:-.4px}" + P + "#sheet .sh-x{width:38px!important;height:38px!important}" +
    /* ㉒ 입력칸 */
    P + "#main input[type=text]," + P + "#main input[type=search]," + P + "#main input:not([type])," + P + "#gsq input{border-radius:15px!important;min-height:48px;transition:border-color .15s ease,box-shadow .15s ease}" +
    P + "#main input[type=text]:focus," + P + "#main input[type=search]:focus," + P + "#main input:not([type]):focus," + P + "#gsq input:focus{border-color:#6d5cff!important;box-shadow:0 0 0 4px rgba(109,92,255,.2)!important;outline:none!important}" +
    /* ㉓ 떠 있는 뒤로·접기 단추 — 유리 */
    L + "#backbtn," + L + "#foldbtn{background:rgba(255,255,255,.8)!important;border-color:rgba(20,28,60,.07)!important;box-shadow:0 12px 26px -12px rgba(30,40,90,.5)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}" +
    K + "#backbtn," + K + "#foldbtn{background:rgba(26,32,44,.78)!important;border-color:rgba(255,255,255,.12)!important;box-shadow:0 12px 26px -12px rgba(0,0,0,.9)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}" +
    /* ───────── 5회차(사용자 「전체적인 디자인, 레이아웃도 고퀄리티로」) — 짜임 ─────────
       먼저 잰 것(18화면): 가장자리 16|16 전부 같음 · 카드 안 여백 20/20 이 52칸인데 🏠 오늘·🌐 시장·🔍 종목만 11~15px · 카드 사이 14px 이 34곳인데 그 셋만 8·12·16 섞임 */
    /* ㉔ 🏠·🌐·🔍 여백을 나머지 화면과 같은 값으로 */
    P + "#sayhero{gap:14px!important}" + P + ".pb3{gap:12px!important}" + P + ".pb3>.pb-fold{margin:0!important}" +
    P + ".pb3>.pb-c.pb-or{padding:20px 18px 18px!important}" + P + ".pb3>.pb-c.pb-q{padding:15px 18px!important}" + P + ".pb-fold>summary{padding:16px 18px!important;min-height:56px;align-items:center}" +
    P + "#mk24{gap:14px!important}" + P + "#mk24>.mk-card:not(.mk-top){padding:20px 18px 18px!important}" +
    P + "#saylist," + P + ".say-sh{padding:18px 18px 10px!important}" + P + ".say-why{padding:18px 18px 12px!important}" +
    P + "#hpgo," + P + "#msbar," + P + "#x18home," + P + "#mk24," + P + "#saylist," + P + "#ezmore{margin-bottom:14px!important}" +
    P + "#hpgo button{min-height:76px;padding:15px 18px!important;gap:14px!important}" + P + "#hpgo .hg-t b{font-size:17px!important;letter-spacing:-.3px}" + P + "#hpgo .hg-t span{font-size:14px!important}" +
    P + "#msbar{padding:15px 18px!important;min-height:56px}" +
    /* ㉕ 오늘의 주문서 — 큰 한마디 · 담는 곳/쉬는 곳을 칩으로 */
    P + ".pb-or>.pb-hd{margin-bottom:10px!important;align-items:center}" + P + ".pb-or>.pb-hd span{font-size:13px!important}" +
    P + ".pb-or .pb-o0{font-size:24px!important;letter-spacing:-.7px;line-height:1.25;margin:2px 0 14px!important}" + P + ".pb-or .pb-o0 small{font-size:15px!important;margin-top:6px!important;font-weight:600;letter-spacing:-.2px}" +
    P + ".pb-or .pb-ol{padding:14px 0!important}" + P + ".pb-or .pb-ol.up>span," + P + ".pb-or .pb-ol.dn>span{font-size:16.5px!important}" +
    P + ".pb-or .pb-ol.wv-on{display:block!important}" + P + ".pb-or .pb-ol.wv-on>i{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;background:rgba(250,204,21,.22);font-size:13.5px!important;margin-bottom:10px}" +
    P + ".pb-or .pb-ol.wv-on>span{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}" +
    ".wv-cg{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;row-gap:12px;align-items:start}" +
    ".wv-cg>b{font-size:14px;font-weight:800;color:var(--text);white-space:nowrap;padding-top:6px}" +
    ".wv-cg>div{display:flex;flex-wrap:wrap;gap:6px}" +
    ".wv-cg span{display:inline-flex;align-items:baseline;gap:5px;padding:5px 11px;border-radius:999px;background:var(--panel2);color:var(--sub);font-size:13.5px;font-weight:600;line-height:1.35;white-space:nowrap}" +
    ".wv-cg .in span{background:rgba(240,68,82,.10);color:var(--text);font-weight:700}" + ".wv-cg .in span em{font-style:normal;font-weight:900;color:var(--up,#d42a38)}" +
    P + ".pb-or .pb-onx{padding-top:12px!important;margin-top:0!important;font-size:13.5px!important;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}" +
    P + ".pb-or .at-box{margin-top:12px}" + P + ".pb-or .pb-tg{margin-top:14px!important}" +
    P + "#sayhero>.say-cta{width:100%!important;padding:16px!important;border-radius:18px!important;font-size:17px!important}" +
    /* ㉖ 🔍 종목 */
    P + "#pickbox{padding:10px 16px 14px!important}" + P + "#pickbox .pk-r{padding:14px 15px!important;margin-top:10px}" +
    /* ───────── 6회차(사용자 「레이아웃 디자인 편의성 사용성 등을 다른 투자 어플들보다 몇 배 더 좋게」) — 손맛 ───────── */
    /* ㉗ 얼마나 읽었는지 머리줄 아래 가는 선 */
    "#wvprog{position:absolute;left:0;bottom:0;height:2.5px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899);opacity:0;transition:opacity .25s ease;pointer-events:none;border-radius:0 2px 2px 0}" +
    "html.pro-sc #wvprog{opacity:1}" +
    /* ㉘ 칩 단추 누르는 높이 34~36 → 40px · 줄·카드 누름 반응 */
    P + ".seg2 button," + P + ".cg-chip," + P + ".mk-tsc button," + P + ".dv-ns button," + P + ".rb-tab{min-height:40px}" +
    P + "#hpgo button:active," + P + ".hub-l button:active," + P + "#main .say-l:active," + P + ".pb-fold>summary:active," + P + ".pb-qr:active{background-color:var(--panel2)!important}" +
    P + ".mk-card," + P + "#main .card{-webkit-touch-callout:none}" +
    /* ㉙ 시장 한 장 창: 손잡이 · 아래로 밀어 닫기 · 둥글게 */
    P + "#mk24sh .mk-shb{border-radius:28px 28px 0 0!important;padding-top:10px!important;overscroll-behavior:contain;touch-action:pan-y}" +
    P + "#mk24sh .mk-shb:before{content:'';display:block;width:42px;height:5px;border-radius:99px;background:var(--line);margin:0 auto 12px;opacity:.9}" +
    P + "#mk24sh{-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}" +
    P + "#mk24sh .mk-sq{gap:9px!important}" + P + "#mk24sh .mk-sq span{border-radius:16px!important;padding:11px 6px!important}" +
    P + "#mk24sh .mk-cv{border-radius:20px!important}" + P + "#mk24sh .mk-sb button{border-radius:16px!important;min-height:50px}" +
    P + "#mk24sh .mk-sb button.pri{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)}" +
    /* ㉚ 🔻 새 돈이면 펼친 칸 */
    P + ".pb-fn{margin-top:16px!important}" + P + ".pb-fa{gap:8px!important}" + P + ".pb-fa button," + P + ".pb-stp button{border-radius:14px!important;min-height:44px}" +
    P + ".pb-fa button.on," + P + ".pb-stp button.on{background:linear-gradient(135deg,#1e2a78,#4f46e5 75%)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 18px -10px rgba(79,70,229,.9)}" +
    P + ".pb-stp button.on small{color:rgba(255,255,255,.82)!important}" +
    P + ".pb-fh{font-size:20px!important;line-height:1.38!important;letter-spacing:-.5px;margin:14px 0 10px!important;text-wrap:balance}" +
    P + ".pb-fb{height:14px!important;border-radius:99px!important;overflow:hidden}" +
    P + ".pb-mr>div{border-radius:16px!important;padding:13px 14px!important}" + P + ".pb-mr{gap:9px!important}" +
    P + ".pb-fsend{border-radius:16px!important;padding:14px 12px!important;background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95);font-size:16px!important}" +
    P + ".pb-fsend small{opacity:.9!important;font-size:12.5px!important}" +
    /* 🩹 종합 검사: pro1226 이 누름 영역을 옆으로 4px 넓힌 단추(바꾸기·같이 보내기·선 층 보기)가 칸 넘침 +4px 로 잡힘 → 위아래로만 */
    P + ".lv-go:after," + P + ".at-go:after," + P + ".x23-lk:after{left:0!important;right:0!important}" +
    /* ───────── 7회차(사용자 「네 추천대로」) — ㉜ 자리 잡을 때까지 가렸다 한 번에 ─────────
       화면을 열거나 탭을 옮기면 0.6~1.8초 동안 「그리고 → 다시 그리고 → 카드가 위에 끼어들고 → 뒤늦게 접힘」이 눈에 보였음(종합 검사: 자료가 0.25초씩 늦으면 시황 2.6 · 시장 흐름 2.6 …)
       → 본문(#main)을 잠깐 투명하게 두고, 높이·위쪽 칸 자리가 0.14초 동안 그대로면 서서히 보여 줌. 탭 옮길 땐 길어야 0.4초, 처음 열 땐 받는 자료가 다 올 때까지 · 길어야 2초(오늘·시장은 맨 위 칸이 늦게 와서 3초) 뒤엔 무조건 보여 줌. 머리줄·아래 탭은 그대로 보임. */
    "html.wv-mask #main,html.wv-mask footer{opacity:0!important;transition:none!important}" +
    "html.wv-rev #main{animation:wvRev .16s ease-out both!important}" +
    "#wvsk{position:fixed;left:16px;right:16px;z-index:5;pointer-events:none}" +
    "@keyframes wvRev{from{opacity:0}to{opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){html.wv-rev #main{animation:none!important}}" +
    /* ⑤ 아래 탭 */
    P + "#bnav button .i{width:58px;height:30px!important;border-radius:999px;margin:0 auto;transition:background-color .25s ease,transform .22s cubic-bezier(.3,1.5,.6,1)}" +
    L + "#bnav button.on .i{background:rgba(49,130,246,.14);color:#1b64da}" + L + "#bnav button.on{color:#1b64da!important;font-weight:800!important}" +
    K + "#bnav button.on .i{background:rgba(120,160,255,.20);color:#9ec0ff}" + K + "#bnav button.on{color:#9ec0ff!important;font-weight:800!important}" +
    P + "#bnav button.on .i{transform:none!important}" +
    "@media (prefers-reduced-motion:reduce){.wv-bg i,.wv-l,.wv-gm:after,.wv-end:after{animation:none!important}.wv-dr{opacity:1}.wv-sp .ln{animation:none!important;opacity:1}.wv-sp .ar,.wv-end{opacity:1!important;animation:none!important}" +
      ".wv-gf,.wv-gm,.wv-gx.now{transition:none!important}html.wv-first #sayhero>*{animation:none!important}}";
  function put(){
    var s = D.getElementById("wow1227css");
    if (!s) { s = D.createElement("style"); s.id = "wow1227css"; s.textContent = css; }
    (D.body || D.head).appendChild(s);
  }
  put(); if (D.readyState !== "complete") W.addEventListener("load", function(){ setTimeout(put, 1400); });
  if (!CALM) { H.classList.add("wv-first"); setTimeout(function(){ H.classList.remove("wv-first"); }, 2600); }

  /* 날씨 그림 — 겹친 조각(해 · 구름 · 빗방울) */
  var DEFS = '<defs><radialGradient id="wvs" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c2"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#ff9f1a"/></radialGradient>' +
             '<linearGradient id="wvc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd9f2"/></linearGradient></defs>';
  var SUNS = '<svg viewBox="0 0 48 48" aria-hidden="true">' + DEFS + '<g stroke="#ffd95e" stroke-width="2.6" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5"/></g><circle cx="24" cy="24" r="10.5" fill="url(#wvs)"/></svg>';
  var CLDS = '<svg viewBox="0 0 48 32" aria-hidden="true">' + DEFS + '<path d="M12 30c-6 0-10-4.200-10-9.200 0-4.600 3.300-8.300 7.800-9C11.400 5.600 16.800 2 23 2c7.300 0 13.300 5.100 14.500 12 5.100.500 8.500 4.200 8.500 8.400C46 27 42.200 30 37.500 30z" fill="url(#wvc)"/></svg>';
  var ICON = {
    sun: '<i class="wv-l wv-sun">' + SUNS + '</i>',
    part: '<i class="wv-l wv-sun sm">' + SUNS + '</i><i class="wv-l wv-cld">' + CLDS + '</i>',
    rain: '<i class="wv-l wv-cld hi">' + CLDS + '</i><i class="wv-l wv-dr d1"></i><i class="wv-l wv-dr d2"></i><i class="wv-l wv-dr d3"></i>'
  };
  function kind(t){ t = String(t || ""); if (t.indexOf("☀") >= 0) return "sun"; if (t.indexOf("🌧") >= 0 || t.indexOf("⛈") >= 0) return "rain"; if (t.indexOf("⛅") >= 0 || t.indexOf("🌤") >= 0 || t.indexOf("☁") >= 0) return "part"; return ""; }

  /* 화면 밖이면 움직임 멈춤 */
  var io = null; try { io = new IntersectionObserver(function(es){ for (var i = 0; i < es.length; i++) es[i].target.classList.toggle("wv-off", !es[i].isIntersecting); }, {rootMargin: "80px"}); } catch(e) {}
  function watch(el){ if (io && !el.__wvio) { el.__wvio = 1; try { io.observe(el); } catch(e) {} } }

  /* ① ② 판정 카드 */
  function hero(){
    var hd = D.querySelector("#main .say-head.ez"); if (!hd) return; watch(hd);
    if (!hd.querySelector(":scope > .wv-bg")) { var bg = D.createElement("i"); bg.className = "wv-bg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<u></u><i class='a'></i><i class='b'></i><i class='c'></i>"; hd.insertBefore(bg, hd.firstChild); }
    var ic = hd.querySelector(".ez-ic");
    if (ic && !ic.getAttribute("data-wvi")) { var k = kind(ic.textContent); if (k) { ic.setAttribute("data-wvi", k); ic.setAttribute("data-wve", ic.textContent); ic.innerHTML = ICON[k]; } }
    /* ② 문장에서 그대로 읽음 — 「50일선 5,299까지 1.0% 남아」(아래) · 「50일선 … 1.2% 위」(위) */
    var h2 = hd.querySelector(".ez-h2"), t = h2 ? String(h2.textContent || "") : "", g = hd.querySelector(":scope > .wv-g");
    var m = /(\d+일선)[^%]{0,24}?까지\s*([\d.]+)\s*%/.exec(t), over = false;
    if (!m) { m = /(\d+일선)[^%]{0,24}?([\d.]+)\s*%\s*위/.exec(t); over = !!m; }
    var sig = m ? m[1] + "|" + m[2] + "|" + over : "";
    if (!m) { if (g) g.remove(); return; }
    if (g && g.getAttribute("data-s") === sig) return;
    if (g) g.remove();
    var d = parseFloat(m[2]); if (!(d >= 0)) return;
    var LN = 72, pos = over ? LN + Math.sqrt(Math.min(d, 10) / 10) * 23 : LN - Math.sqrt(Math.min(d, 15) / 15) * 60;   /* 가까울 때도 떨어져 보이게 제곱근 눈금 — 그림일 뿐 눈금 숫자는 안 적음 */ pos = Math.max(5, Math.min(96, pos));
    g = D.createElement("div"); g.className = "wv-g" + (over ? " over" : ""); g.setAttribute("data-s", sig); g.setAttribute("aria-hidden", "true");
    g.innerHTML = '<span class="wv-gx now">지금</span><div class="wv-gt"><i class="wv-gf"></i><i class="wv-gl" style="left:' + LN + '%"></i><i class="wv-gm"></i></div><span class="wv-gx ln" style="left:' + LN + '%">' + m[1] + '</span>';
    var bd = hd.querySelector(":scope > .say-bd"); hd.insertBefore(g, bd || null);
    var set = function(){ var f = g.querySelector(".wv-gf"), mk = g.querySelector(".wv-gm"), nw = g.querySelector(".now"); if (f) f.style.width = pos + "%"; if (mk) mk.style.left = pos + "%"; if (nw) nw.style.left = Math.max(6, Math.min(94, pos)) + "%"; };
    if (CALM) set(); else requestAnimationFrame(function(){ requestAnimationFrame(set); });
  }

  /* ③ 지수 칸 흐름 선 */
  var COL = {"코스피": "kospi", "코스닥": "kosdaq", "S&P": "sp500", "나스닥": "nasdaq"}, HIST = null, histP = null;
  function hist(){
    if (histP) return histP;
    histP = fetch("archive/mb/market/history.csv?" + Math.floor(Date.now() / 1800000)).then(function(r){ if (!r.ok) throw 0; return r.text(); }).then(function(txt){
      var rows = txt.trim().split(/\r?\n/), head = rows[0].split(","), out = {};
      head.forEach(function(h){ out[h] = []; });
      /* 12/27 사용자 「이거 30일 차트야?」 — history.csv 는 달력 날짜(주말·휴일은 앞 값 그대로)라 「30일」이 실제론 22거래일쯤이었음 → 토·일 줄과 앞 값과 똑같은 줄은 빼서 거래일만 남김 */
      for (var i = 1; i < rows.length; i++) { var c = rows[i].split(","), wd = new Date(c[0] + "T00:00:00Z").getUTCDay(); if (wd === 0 || wd === 6) continue;
        for (var j = 1; j < head.length; j++) { var v = parseFloat(c[j]), a = out[head[j]]; if (isFinite(v) && v > 0 && a[a.length - 1] !== v) a.push(v); } }
      HIST = out; return out;
    }).catch(function(){ histP = null; return null; });
    return histP;
  }
  /* 12/27 타일 차트를 「석 달(60거래일) + 그 시장이 실제로 보는 기준선(50일선·200일선)」으로 — 아래 큰 카드가 「50일선까지 1.0%」라고 말하는데 차트는 30일 값만 보여 주던 것을 같은 말로 맞춤.
     자료: archive/mb/market/bear.json markets[].meet.lines[0].hist = [종가, 기준선] 60거래일(서버가 매일 계산). 없으면(코스닥 등) history.csv 거래일 60개 · 선 없이. */
  var BEARL = null, bearP = null, BK = {kospi: "kospi", kosdaq: "kosdaq", sp500: "sp500", nasdaq: "nasdaq"};
  function bearL(){
    if (bearP) return bearP;
    bearP = fetch("archive/mb/market/bear.json?" + Math.floor(Date.now() / 1800000)).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(o){
      var m = {}; ((o && o.markets) || []).forEach(function(x){ var l = x && x.meet && x.meet.lines && x.meet.lines[0]; if (x && x.key && l && l.hist && l.hist.length >= 20 && l.n) m[x.key] = {n: l.n, h: l.hist}; });
      BEARL = m; return m; }).catch(function(){ BEARL = {}; return BEARL; });
    return bearP;
  }
  function spark(vals, up, line){
    var all = line ? vals.concat(line) : vals, n = vals.length, lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), sp = (hi - lo) || 1, Wd = 100, Ht = 40, pts = [], d2 = "";
    if (line) for (var q = 0; q < line.length; q++) d2 += (q ? " L" : "M") + ((q / (line.length - 1)) * 95).toFixed(2) + " " + (5 + (1 - (line[q] - lo) / sp) * (Ht - 12)).toFixed(2);
    for (var i = 0; i < n; i++) pts.push([(i / (n - 1)) * 95, 5 + (1 - (vals[i] - lo) / sp) * (Ht - 12)]);
    var d = "M" + pts[0][0].toFixed(2) + " " + pts[0][1].toFixed(2);
    for (var k = 1; k < n; k++) { var a = pts[k - 1], b = pts[k], mx = (a[0] + b[0]) / 2; d += " C" + mx.toFixed(2) + " " + a[1].toFixed(2) + " " + mx.toFixed(2) + " " + b[1].toFixed(2) + " " + b[0].toFixed(2) + " " + b[1].toFixed(2); }
    var c = up ? "var(--up,#d42a38)" : "var(--down,#1b64da)", id = "wvg" + (up ? "u" : "d");
    return {svg: '<svg class="wv-sp" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (up ? "#f04452" : "#3182f6") + '" stop-opacity=".30"/><stop offset="1" stop-color="' + (up ? "#f04452" : "#3182f6") + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="ar" d="' + d + ' L95 40 L0 40 Z" fill="url(#' + id + ')"/>' + (d2 ? '<path class="l2" d="' + d2 + '"/>' : '') + '<path class="ln" d="' + d + '" style="stroke:' + c + '"/></svg>', y: pts[n - 1][1], c: c};
  }
  function tiles(){
    var list = D.querySelectorAll("#main .say-ts > div"); if (!list.length) return;
    if (!HIST) { hist().then(function(h){ if (h) later(); }); return; }
    if (!BEARL) { bearL().then(function(){ later(); }); return; }
    for (var i = 0; i < list.length; i++) {
      var el = list[i], sm = el.querySelector("small"), b = el.querySelector("b"); if (!sm || !b) continue;
      var name = String(sm.textContent || ""), col = null; for (var k in COL) if (name.indexOf(k) >= 0) { col = COL[k]; break; }
      var arr = col && HIST[col], BL = col && BEARL[BK[col]], line = null; if (!BL && (!arr || arr.length < 12)) continue;
      var vals = BL ? BL.h.slice(-60).map(function(x){ return x[0]; }) : arr.slice(-60); if (BL) line = BL.h.slice(-60).map(function(x){ return x[1]; });
      if (vals.some(function(v){ return !(v > 0); }) || (line && line.some(function(v){ return !(v > 0); }))) { line = null; if (!arr || arr.length < 12) continue; vals = arr.slice(-60); }
      var up = b.classList.contains("up") || (!b.classList.contains("dn") && vals[vals.length - 1] >= vals[vals.length - 2]);
      var sig = col + ":" + vals.length + ":" + vals[vals.length - 1] + ":" + up + ":" + (line ? line[line.length - 1] : "");
      if (el.getAttribute("data-wvs") === sig && el.querySelector(".wv-sp")) continue;
      [].forEach.call(el.querySelectorAll(".wv-sp,.wv-cap,.wv-end"), function(x){ x.remove(); });
      var s = spark(vals, up, line); el.classList.add("wv-t"); el.setAttribute("data-wvs", sig);
      el.insertAdjacentHTML("beforeend", '<i class="wv-cap" aria-hidden="true">' + (vals.length >= 55 ? "최근 석 달" : "최근 " + vals.length + "거래일") + (line ? ' · <u></u>' + BL.n + '일선' : '') + '</i>' + s.svg);
      var sv = el.querySelector(".wv-sp"), dot = D.createElement("i"); dot.className = "wv-end"; dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = "left:95%;margin:0 0 0 -4px;bottom:" + Math.max(0, 26 + (40 - s.y) / 40 * 46 - 4).toFixed(1) + "px;background:" + s.c + ";--wvc:" + (up ? "rgba(240,68,82,.55)" : "rgba(49,130,246,.55)");
      el.appendChild(dot);
    }
  }


  /* ⑥ 시장 맨 위 카드 — 빛 + 오른 곳·내린 곳 비율 띠(칩 숫자 그대로) */
  function mkt(){
    var c = D.querySelector("#mk24 .mk-card.mk-top"); if (!c) return; watch(c);
    if (!c.querySelector(":scope > .wv-bg")) { var bg = D.createElement("i"); bg.className = "wv-bg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<u></u><i class='a'></i><i class='b'></i><i class='c'></i>"; c.insertBefore(bg, c.firstChild); }
    var ch = c.querySelector(".mk-ch"); if (!ch) return;
    var ub = ch.querySelector("span.up b"), db = ch.querySelector("span.dn b"), u = ub ? parseInt(ub.textContent, 10) : NaN, d = db ? parseInt(db.textContent, 10) : NaN, br = c.querySelector(":scope > .wv-br");
    if (!(u >= 0) || !(d >= 0) || u + d === 0) { if (br) br.remove(); return; }
    var sig = u + ":" + d; if (br && br.getAttribute("data-s") === sig) return; if (br) br.remove();
    br = D.createElement("div"); br.className = "wv-br"; br.setAttribute("data-s", sig); br.setAttribute("aria-hidden", "true"); br.innerHTML = '<i class="u"></i><i class="d"></i>';
    c.insertBefore(br, ch);
    var set = function(){ var a = br.children; a[0].style.flexBasis = (u / (u + d) * 100) + "%"; a[1].style.flexBasis = (d / (u + d) * 100) + "%"; };
    if (CALM) set(); else requestAnimationFrame(function(){ requestAnimationFrame(set); });
  }

  /* ④ 등락 숫자 올라오기 — 처음 본 글자만 · 끝나면 원래 글자 그대로 */
  var seen = {};
  function count(){
    if (CALM) return;
    var list = D.querySelectorAll("#main .say-ts b,#main .mg-kv>div>b,#mk24 .mk-top .mk-ch b");
    for (var i = 0; i < list.length; i++) (function(b){
      if (b.children.length) return; var raw = b.textContent, m = /^([+−-]?)(\d+(?:\.\d+)?)(%|개|곳)?$/.exec(raw.trim()); if (!m || seen[raw] || b.__wv) return; var sfx = m[3] || "";
      seen[raw] = 1; b.__wv = 1;
      var to = parseFloat(m[2]), dec = (m[2].split(".")[1] || "").length, t0 = 0, dur = 750;
      function step(ts){ if (!t0) t0 = ts; if (!b.isConnected) return; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        if (p >= 1) { b.textContent = raw; b.__wv = 0; return; } b.textContent = m[1] + (to * e).toFixed(dec) + sfx; requestAnimationFrame(step); }
      requestAnimationFrame(step);
    })(list[i]);
  }

  function big(){ var l = D.querySelectorAll('#main .mg-kv>div>b:not(.wv-n)'); for (var i = 0; i < l.length; i++) if (String(l[i].textContent || '').trim().length <= 8) l[i].classList.add('wv-n'); }

  /* ⑱ 파란 큰 단추 찾기 — 배경이 파랑 한 색이고 폭 120·높이 40 넘는 단추만 */
  var BLUE = {"rgb(49, 130, 246)": 1, "rgb(37, 99, 235)": 1, "rgb(47, 111, 223)": 1, "rgb(47, 111, 228)": 1, "rgb(27, 100, 218)": 1, "rgb(36, 104, 224)": 1, "rgb(59, 125, 221)": 1};
  function pri(){
    var l = D.querySelectorAll("#main button:not(.wv-pri):not([data-wvp]),#sheet button:not(.wv-pri):not([data-wvp])"), n = 0;
    for (var i = 0; i < l.length && n < 500; i++) { var b = l[i]; n++; b.setAttribute("data-wvp", "1");
      if (b.offsetWidth < 120 || b.offsetHeight < 40) continue;
      var cs = getComputedStyle(b); var m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(cs.backgroundColor), blue = BLUE[cs.backgroundColor] || (m && +m[3] >= 200 && +m[1] <= 70 && +m[2] >= 85 && +m[2] <= 150);
      if (blue && cs.backgroundImage === "none") b.classList.add("wv-pri"); }
  }

  /* ㉕ 주문서 「담는 곳 · 쉬는 곳」 → 칩 (글은 그대로 두고 보이는 모양만 · 못 읽으면 원래대로) */
  function chips(){
    var l = D.querySelectorAll("#main .pb-or .pb-ol.keep");
    for (var i = 0; i < l.length; i++) {
      var p = l[i], sp = p.querySelector(":scope > span"); if (!sp) continue;
      var sig = sp.textContent, old = p.querySelector(":scope > .wv-cg");
      if (old && old.getAttribute("data-s") === sig) continue; if (old) old.remove(); p.classList.remove("wv-on");
      var rows = [], ok = true, cur = null;
      [].forEach.call(sp.childNodes, function(n){
        if (n.nodeType === 1 && n.tagName === "B") { cur = {k: n.textContent.trim(), v: ""}; rows.push(cur); }
        else if (n.nodeType === 1 && n.tagName === "BR") { cur = null; }
        else if (n.nodeType === 3) { if (cur) cur.v += n.nodeValue; else if (n.nodeValue.trim()) ok = false; }
        else ok = false;
      });
      if (!ok || !rows.length) continue;
      var g = D.createElement("div"); g.className = "wv-cg"; g.setAttribute("data-s", sig); g.setAttribute("aria-hidden", "true");
      for (var r = 0; r < rows.length && ok; r++) {
        var items = rows[r].v.split("·").map(function(x){ return x.trim(); }).filter(Boolean); if (!items.length || items.some(function(x){ return x.length > 14; })) { ok = false; break; }
        var b = D.createElement("b"); b.textContent = rows[r].k; var d = D.createElement("div"); if (/담/.test(rows[r].k)) d.className = "in";
        items.forEach(function(t){ var c = D.createElement("span"), m = /^(.*?)\s+(\d+(?:\.\d+)?%)$/.exec(t); if (m) { c.appendChild(D.createTextNode(m[1])); var e = D.createElement("em"); e.textContent = m[2]; c.appendChild(e); } else c.textContent = t; d.appendChild(c); });
        g.appendChild(b); g.appendChild(d);
      }
      if (!ok) continue;
      p.appendChild(g); p.classList.add("wv-on");
    }
  }

  /* ㉗ 읽은 만큼 선 — 머리줄 아래 가는 선(머리줄은 원래부터 내려가면 숨고 올리면 나옴 · 그 장치는 건드리지 않음) */
  (function(){
    var prog = null, tk = false;
    function on(){ tk = false; var hd = D.querySelector("header"); if (!hd) return;
      if (!prog) { prog = D.createElement("i"); prog.id = "wvprog"; prog.setAttribute("aria-hidden", "true"); hd.appendChild(prog); }
      var y = W.pageYOffset || H.scrollTop || 0, max = Math.max(1, H.scrollHeight - W.innerHeight); prog.style.transform = "scaleX(" + Math.max(0, Math.min(1, y / max)).toFixed(4) + ")"; }
    W.addEventListener("scroll", function(){ if (!tk) { tk = true; requestAnimationFrame(on); } }, {passive: true});
  })();

  /* ㉛ 옆으로 밀어 옆 탭으로(위 작은 탭: 13곳 ↔ 시황 ↔ 시장 흐름 ↔ 피드 …) — 옆으로 미는 줄·그림·창 안에서는 안 함 · 화면 가장자리(아이폰 뒤로 가기)는 건드리지 않음 */
  (function(){
    var x0 = 0, y0 = 0, t0 = 0, okS = false;
    function blocked(t){
      for (var n = t; n && n !== D.body && n !== H; n = n.parentNode) {
        if (n.nodeType !== 1) continue; var tag = n.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "CANVAS" || tag === "svg" || tag === "SVG" || tag === "HEADER" || tag === "NAV") return true;
        if (n.id === "main") continue;
        var cs = getComputedStyle(n); if (cs.position === "fixed") return true;
        if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && n.scrollWidth > n.clientWidth + 4) return true;
      }
      return false;
    }
    D.addEventListener("touchstart", function(e){ okS = false; if (e.touches.length !== 1) return; var t = e.touches[0];
      if (t.clientX < 30 || t.clientX > W.innerWidth - 30) return; if (D.body.classList.contains("sheet-open")) return; if (blocked(e.target)) return;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); okS = true; }, {passive: true});
    D.addEventListener("touchend", function(e){ if (!okS) return; okS = false; var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - x0, dy = t.clientY - y0; if (Date.now() - t0 > 600 || Math.abs(dx) < 84 || Math.abs(dx) < Math.abs(dy) * 2.6) return;
      var sel = W.getSelection && String(W.getSelection()); if (sel) return;
      var tabs = D.getElementById("tabs"); if (!tabs || tabs.classList.contains("none")) return;
      var list = [].slice.call(tabs.querySelectorAll(".tab:not(.tab-lab)")), i = -1; for (var k = 0; k < list.length; k++) if (list[k].classList.contains("on")) i = k;
      if (i < 0) return; var to = list[i + (dx < 0 ? 1 : -1)]; if (!to) return;
      try { to.click(); } catch(x) {} }, {passive: true});
    D.addEventListener("touchcancel", function(){ okS = false; }, {passive: true});
  })();

  /* ㉙ 시장 한 장 창 — 맨 위에서 아래로 밀면 따라 내려오고 110px 넘기면 닫힘(✕ 를 누른 것과 같음) */
  (function(){
    var sh = null, y0 = 0, dy = 0, live = false;
    D.addEventListener("touchstart", function(e){ live = false; var b = e.target && e.target.closest && e.target.closest("#mk24sh .mk-shb"); if (!b || e.touches.length !== 1 || b.scrollTop > 0) return; sh = b; y0 = e.touches[0].clientY; dy = 0; live = true; }, {passive: true});
    D.addEventListener("touchmove", function(e){ if (!live || !sh) return; dy = e.touches[0].clientY - y0;
      if (dy <= 0 || sh.scrollTop > 0) { if (dy < -6) live = false; sh.style.transition = ""; sh.style.transform = ""; return; }
      sh.style.transition = "none"; sh.style.transform = "translateY(" + Math.round(dy * 0.9) + "px)"; }, {passive: true});
    function end(){ if (!live || !sh) return; live = false; var b = sh; b.style.transition = "";
      if (dy > 110) { var x = D.querySelector("#mk24sh [data-mk24x]"); b.style.transform = ""; if (x) try { x.click(); } catch(er) {} }
      else b.style.transform = ""; }
    D.addEventListener("touchend", end, {passive: true}); D.addEventListener("touchcancel", end, {passive: true});
  })();

  /* ㉜ 자리 잡을 때까지 가렸다 한 번에 */
  (function(){
    var tmr = 0, cap = 0, seq = 0, firstOn = false;
    function sig(m){ var s = m.scrollHeight + "|" + m.children.length, c = m.children; for (var i = 0; i < c.length && i < 6; i++) s += "|" + c[i].offsetTop + ":" + c[i].offsetHeight; return s; }
    var NEED = {mkt: "#mk24 .mk-top", home: "#sayhero .say-head", "": "#sayhero .say-head", market: "#mktoc"};
    /* ⚡ 12/31 14차 — 탭을 옮겨 올 때도: 시황은 맨 위 칩 줄(📄 리포트 PDF …)·채점 한 줄이 본문보다 늦게 끼어들어 카드를 두 번 밀어냈음 → 그 칩 줄이 올 때까지(길어야 1.5초) 가렸다 한 번에 */
    var TABNEED = {market: "#mktoc", mkt: "#mk24 .mk-top", port: "#main .vd-in"};      /* 포트: 🧭 오늘의 결론 상자가 늦게 맨 위에 끼어들던 것 */      /* 13곳: 맨 위 카드가 오기 전에 아래 칸(왜 움직였나·규칙 통장)이 한순간 맨 위에 보였다 다시 가려지던 것 */      /* 처음 열 때 그 화면의 맨 위 칸이 올 때까지(늦게 끼어드는 칸) */
    function need(){ var k = (location.hash || "").slice(1).split("~")[0], q = NEED[k]; return !q || !!D.querySelector(q); }
    function ready(m){ if (!m.children.length) return false; if (m.querySelector(":scope > .wow-sk")) return false; var t = m.textContent || ""; return t.replace(/\s+/g, "").length > 12; }
    function reveal(){ clearInterval(tmr); clearTimeout(cap); tmr = 0; cap = 0; firstOn = false; var k = D.getElementById("wvsk"); if (k) k.remove(); if (!H.classList.contains("wv-mask")) return;
      H.classList.remove("wv-mask"); H.classList.add("wv-rev"); setTimeout(function(){ H.classList.remove("wv-rev"); }, 260); }
    function mask(maxMs, first, sel){
      var m = D.getElementById("main"); if (!m || W.__wvNoMask) return; try { if (localStorage.getItem("wv_nomask") === "1") return; } catch(e) {} if (H.classList.contains("g1216on")) return;      // 지난 화면 먼저 보여 주는 중이면 그쪽에 맡김
      if (firstOn && !first) return;                                   // 처음 열기 가림이 도는 중이면(앱이 켜지며 스스로 화면을 옮김) 짧은 가림으로 바꾸지 않음
      if (first) { firstOn = true;                                     // 처음 열 때만: 빈 화면 대신 회색 뼈대(앱이 원래 쓰던 모양)
        try { if (!D.getElementById("wvsk")) { var k = D.createElement("div"); k.id = "wvsk"; k.setAttribute("aria-hidden", "true"); k.innerHTML = '<div class="wow-sk tall"></div><div class="wow-sk"></div><div class="wow-sk"></div>'; var hd = D.querySelector("header"); k.style.top = ((hd ? hd.getBoundingClientRect().bottom : 60) + 4) + "px"; D.body.appendChild(k); } } catch(e) {} }
      var my = ++seq, last = "", same = 0, t0 = Date.now();
      clearInterval(tmr); clearTimeout(cap); H.classList.remove("wv-rev"); H.classList.add("wv-mask");
      cap = setTimeout(reveal, maxMs);
      tmr = setInterval(function(){ if (my !== seq) return; var s; try { s = ready(m) ? sig(m) : ""; } catch(e) { return reveal(); }
        var fly = 0; try { fly = W.__wvNet && W.__wvNet.p > 0 ? 1 : 0; } catch(e) {}      /* 받는 중인 자료가 있으면 더 기다림(index.html 맨 위 __wvNet · 그래도 정한 시간 넘으면 보여 줌) */
        if (s && s === last && !fly && (sel ? !!D.querySelector(sel) : (!first || need()))) { same += 35; if (same >= (first ? 210 : 140) && Date.now() - t0 >= 120) reveal(); } else { same = 0; last = s; } }, 35);
    }
    W.__wvMask = mask;
    try { if (performance.now() < 5000 && D.readyState !== "complete") var k0 = (location.hash || "").slice(1).split("~")[0]; mask(NEED[k0] ? 3000 : 2000, true); } catch(e) {}
    var wrapped = false;
    function wrap(){ if (wrapped || typeof W.go !== "function") return; var g0 = W.go; if (g0.__wvm) return; wrapped = true;
      var g1 = function(k){ try { var now = W.curKey ? W.curKey() : W.cur; if (!D.body.classList.contains("sheet-open") && !(k && k === now)) { if (TABNEED[k]) mask(1500, false, TABNEED[k]); else mask(400); } } catch(e) {} return g0.apply(this, arguments); }; /* 같은 화면을 다시 누른 건 가리지 않음 */ g1.__wvm = 1; W.go = g1; }
    wrap(); if (!wrapped) W.addEventListener("load", wrap);
    W.addEventListener("popstate", function(){ try { if (!D.body.classList.contains("sheet-open") && !D.querySelector("#mk24sh.on,#gsq,#gdq")) mask(400); } catch(e) {} });
    W.addEventListener("pageshow", function(e){ if (e && e.persisted) reveal(); });
  })();
  var st = 0;
  function run(){ st = 0; try { hero(); } catch(e) {} try { mkt(); } catch(e) {} try { tiles(); } catch(e) {} try { big(); } catch(e) {} try { chips(); } catch(e) {} try { pri(); } catch(e) {} try { count(); } catch(e) {} }
  function later(){ if (!st) st = setTimeout(run, 60); }
  function boot(){
    later();
    try { new MutationObserver(function(ms){ for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t && t.nodeType === 1 && t.closest && t.closest(".wv-g,.wv-sp,.wv-bg,.wv-br,.wv-cg,.ez-ic[data-wvi]")) continue; later(); return; } }).observe(D.getElementById("main") || D.body, {childList: true, subtree: true}); } catch(e) {}
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
;
__bk(118);
/* ======== trim1228.js ======== */
/* ✂️ trim1228.js — 12/28 「비우는 작업」 (사용자: 편의성·가독성 극대화 · 안 보는 건 지우자 → 고른 것 「없애거나 네 생각대로」)
   근거: archive/x/usage_pub.json 12/8~12/28 (열림 463 · 누를 수 있는 것 760가지 중 544가지가 3번 이하)
   원본에서 걷어낸 것(각 파일에 「✂️ 12/28 비우기」 주석):
     · 화면: 📊 성적표(#score) · 🎲 오를 확률(#prob — 신호 한눈에 안에 요약 있음) · 🩻 포트 진단(#diag) · 📏 40주선 백테스트 입구
       → nav2.js(탭) · ux1112b.js(연구실·보내기 목록) · gsearch.js(메뉴 찾기) · ux1116.js(신호 한눈에 「전체 보기」)
     · 🌐 시황: 🪞 어제 한 말→결과(pb1207) · 🗓️ 이번 주 숫자 복기(plus2) · 📊 전략 대시보드(views) · 아침 30초 4/5 성향별 할 일 + 조언 성적표 + 반론(ux1119 → 카드 4장)
     · 🧲 수급: 같이 산 종목 · 하루도 안 쉬고 · 먼저 알고 보세요 뺌, 집중 매수 순위 10 → 5줄(flow)
     · 🎯 ELS: 👯 같은 기초자산 형제(ux1207)
   이 파일이 하는 것:
     ① 옛 주소·알림·앱 안 링크(#score·#prob·#diag)는 가까운 화면으로 보냄 — 죽은 링크 없게
     ② 💼 포트: 「오늘의 결론」 + 성적(요약·그래프·시장 비교) + 🎛 설계기만. 나머지 칸과 그 바로가기 칩은 안 그림(계산·기록은 그대로)
   되돌리기: 브랜치 backup-before-trim-1228 · 이 파일만 끄려면 📦list 에서 trim1228.js 줄 빼고 python3 tools/bundle.py */
(function(){
  var MAP = {score: "port", prob: "sigall", diag: "prop"};
  var g0 = window.go;
  if (typeof g0 === "function" && !g0.__trim){
    var g1 = function(key, id){ if (MAP[key]){ key = MAP[key]; id = undefined; } return g0.call(this, key, id); };
    g1.__trim = 1; window.go = g1;
  }
  function fix(){ try { var k = window.curKey ? window.curKey() : window.cur; if (MAP[k] && typeof window.go === "function") window.go(MAP[k]); } catch(e) {} }
  if (document.readyState === "complete") setTimeout(fix, 0); else window.addEventListener("load", function(){ setTimeout(fix, 0); });
  var GONE = ["povoice", "poconc", "potl", "poviews", "popeers", "poct", "podt", "ldsec", "xrsec", "drsec", "potm"];
  var css = GONE.map(function(i){ return "#" + i + ",.fold-jump [data-j=" + i + "]"; }).join(",") +
    ",.trim-x,#pobody .po-inf,#pobody .po-vw,#pobody #potl + .sec,#pobody .fold-jump [data-ldj]{display:none!important}";
  var st = document.createElement("style"); st.id = "trim1228"; st.textContent = css; document.head.appendChild(st);
})();
;
__bk(119);
__be(10);
