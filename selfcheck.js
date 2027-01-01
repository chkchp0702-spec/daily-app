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
