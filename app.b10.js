/* 📦 app.b10.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 10/10 (shelter.js … shelter.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(10,109,["shelter.js"],[4]);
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
__bk(109);
__be(10);
