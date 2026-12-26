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
