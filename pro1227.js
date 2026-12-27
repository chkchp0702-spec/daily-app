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
