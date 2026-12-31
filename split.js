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
