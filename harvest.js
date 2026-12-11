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
