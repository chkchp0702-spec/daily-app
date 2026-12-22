/* 📦 app.b10.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 10/10 (harvest.js … shelter.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(10,108,["harvest.js", "shelter.js"],[4, 48]);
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
__bk(108);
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
