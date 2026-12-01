/* 📦 app.b09.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 9/9 (notice.js … stab.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(9,93,["notice.js", "stab.js"],[4, 80]);
/* ======== notice.js ======== */
/* 📢 11/25 안내 공지 — 사용자 「어플 처음에 안내 공지를 띄우자」
   계산 저장소(market-strategy-report)가 11/24 저녁부터 GitHub 에 막힘 → 11/27 부터 오라클 서버로 옮겨 정상 계산. 서버 자료가 36시간 넘게 묵을 때만 공지.
   하는 일: 앱을 열 때(탭/창 하나에 한 번) 가운데 안내 창 + 닫은 뒤에도 맨 위에 얇은 띠 한 줄.
   저절로 사라짐: 막힌 저장소의 자료(raw)를 다시 읽을 수 있으면 = 풀린 것 → 창·띠 모두 안 띄움.
   끄기: index.html 에서 notice.js 줄을 빼면 끝 (정상화되면 뺄 것) */
(function(){
  var D = document;
  var MSG_T = "📢 안내";
  var MSG_B = "현재 자료 서버(GitHub) 문제로 <b>시황·두뇌·계기판·포트 등 분석 자료가 한동안 새로 나오지 않고</b> 있음.<br><br>" +
              "이용에 착오 없으시길 바람.<br><br>" +
              "<b>이 공지가 사라지면 해결된 것</b>으로 보시면 됨.";
  var PROBE = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/kick.json?";

  function ss(k, v){ try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch(x){ return null; } }

  function bar(){
    if (D.getElementById("ntc-bar")) return;
    var b = D.createElement("div");
    b.id = "ntc-bar";
    b.style.cssText = "position:sticky;top:0;z-index:9998;background:#fff4d6;color:#6b4a00;border-bottom:1px solid #f0d58a;font-size:13px;line-height:1.4;padding:calc(env(safe-area-inset-top,0px) + 7px) 12px 7px;text-align:center;cursor:pointer";
    b.innerHTML = "⚠ 분석 자료가 <b>잠시 멈춤</b> (자료 서버 문제) · 눌러서 보기";
    b.onclick = pop;
    D.body.insertBefore(b, D.body.firstChild);
  }

  function pop(){
    if (D.getElementById("ntc-pop")) return;
    var w = D.createElement("div");
    w.id = "ntc-pop";
    w.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px";
    w.innerHTML = '<div style="background:#fff;color:#222;max-width:360px;width:100%;border-radius:16px;padding:22px 20px 16px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:15px;line-height:1.6">' +
      '<div style="font-size:18px;font-weight:700;margin-bottom:10px">' + MSG_T + '</div>' +
      '<div>' + MSG_B + '</div>' +
      '<button id="ntc-ok" style="margin-top:16px;width:100%;padding:12px;border:0;border-radius:10px;background:#2b6cff;color:#fff;font-size:16px;font-weight:600">확인</button></div>';
    D.body.appendChild(w);
    function close(){ ss("ntc1125", "1"); if (w.parentNode) w.parentNode.removeChild(w); }
    D.getElementById("ntc-ok").onclick = close;
    w.addEventListener("click", function(ev){ if (ev.target === w) close(); });
  }

  function show(){ bar(); if (ss("ntc1125") !== "1") pop(); }

  /* 🩹 11/27 정상화 — 자료는 이제 오라클 서버에서 새로 나옴(시황·두뇌·계기판·포트).
     서버 계기판(market/bear.json)의 계산 시각이 36시간 안이면 「정상」으로 보고 공지를 안 띄움.
     서버도 못 읽거나 36시간 넘게 묵었을 때만 띄움. */
  var SRVP = "https://168-110-49-71.sslip.io/market/bear.json?";
  function fresh(at){
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(at || ""); if (!m) return false;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]);   /* KST → UTC */
    return (Date.now() - t) < 36 * 3600 * 1000;
  }
  /* 🔧 11/30 서버(sslip.io)에 직접 못 닿는 곳(회사망·느린 통신 8초 넘김)에서도 앱은 같은 주소의 사본(archive/m — 10~20분마다 받아 둠)으로 새 자료를 보여 주는데
     공지만 「자료 멈춤」이라고 뜨던 것 → 서버를 못 읽으면 앱 사본의 계산 시각을 한 번 더 보고, 그것도 36시간 넘게 묵었거나 못 읽을 때만 띄움 */
  var COPY = "archive/m/market/bear.json?";
  function copyCheck(){
    fetch(COPY + Math.floor(Date.now() / 300000), {cache: "no-store"}).then(function(r){
      if (!r.ok) throw 0; return r.json();
    }).then(function(j){ if (!fresh(j && j.at)) show(); }).catch(function(){ show(); });
  }
  function go(){
    var done = false;
    var t = setTimeout(function(){ if (!done){ done = true; copyCheck(); } }, 8000);
    fetch(SRVP + Math.floor(Date.now() / 300000), {cache: "no-store"}).then(function(r){
      if (!r.ok || r.headers.get("X-From-Cache")) throw 0;
      return r.json();
    }).then(function(j){
      if (done) return; done = true; clearTimeout(t);
      if (!fresh(j && j.at)) copyCheck();
    }).catch(function(){ if (!done){ done = true; clearTimeout(t); copyCheck(); } });
  }

  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", go); else go();
})();
;
__bk(93);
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
    b.querySelector("button").onclick = function(){ b.remove(); try { if (window.getJSONdrop) getJSONdrop(); G(window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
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
      el.querySelector("button").onclick = function(){ try { if (window.getJSONdrop) getJSONdrop(); G(window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
    }
  }, 3000);
})();
;
__bk(94);
__be(9);
