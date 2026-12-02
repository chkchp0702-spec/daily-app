/* 🎚 12/2 A12/2-1 「종가 다이얼 — 오늘 시장이 이만큼 움직이면?」 (사용자 12/2 「2-1 진행」)
   🏠 🚧 오늘 바뀔 수 있는 곳 카드 안에 다이얼 하나: −5% … +5% 를 끌면
   ① 13곳(미국은 S&P500·나스닥100 한 묶음)이 「그만큼 움직인 뒤 선까지 남은 거리」 순으로 다시 줄 서고
   ② 그 움직임이면 선을 넘는 곳은 불이 켜지며 「주식 0% → 50%」 꼬리표
   ③ 💰 100만원(💼 기본 포트 기준)일 때 미국이 넘으면 3일 뒤 주식 몫이 얼마가 되는지(say.js E.next 의 같은 숫자)
   새 자료·새 판정 없음 — say.js 가 그린 숫자(window.__ezE.edges · next · mix)를 화면 안에서 다시 셈할 뿐 · 종가 기준 · 예측 아님
   지역 칩(전체·한국·미국·중국·홍콩·일본)을 고르면 그 시장만 움직임 · 값은 손을 떼도 남고 「0으로」 단추로 되돌림(읽을 시간) · 저장 안 함
   say.js 가 4초마다 다시 그려도(카드 글자 바뀔 때만) 다이얼은 같은 값으로 다시 붙음 */
(function(){
  var V = 0, RG = "all", RGN = [["all", "전체"], ["kr", "한국"], ["us", "미국"], ["cn", "중국·홍콩"], ["jp", "일본"]];
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v == null || isNaN(v) ? "–" : Math.round(v).toLocaleString("ko-KR"); }
  function reg(x){
    var k = String(x.key || "") + " " + String(x.name || "");
    if (/kospi|kosdaq|코스피|코스닥/i.test(k)) return "kr";
    if (/sp500|nasdaq|sox|미국|나스닥|반도체/i.test(k)) return "us";
    if (/nikkei|n225|topix|닛케이|일본/i.test(k)) return "jp";
    return "cn";
  }
  function all(){ var E = window.__ezE, G = E && E.edges; return G ? G.hot.concat(G.warm, G.far) : []; }
  /* 움직임 m% 뒤 선까지 거리: ↑ 선 = 선/(지금×(1+m)) − 1 (0 이하면 넘음) · ↓ 선 = 1 − 선/(지금×(1+m)) (0 아래면 내려감) */
  function after(x, m){
    var f = 1 + m / 100;
    if (x.dir === "up"){ var d = x.over ? 0 : x.d; return ((1 + d / 100) / f - 1) * 100; }
    return (1 - (1 - x.d / 100) / f) * 100;
  }
  function calc(){
    return all().map(function(x){
      var m = RG === "all" || reg(x) === RG ? V : 0, d2 = after(x, m), flip = x.dir === "up" ? (d2 <= 0.0001 && !x.over) : d2 < 0;
      var held = x.dir === "up" && x.over && d2 <= 0.0001, lost = x.dir === "up" && x.over && !held;   // 이미 넘은 곳이 다시 선 아래로 내려오면 「넘은 게 취소」
      return {x: x, m: m, d2: d2, flip: flip, held: held, lost: lost};
    }).sort(function(a, b){
      var fa = a.flip || a.held || a.lost, fb = b.flip || b.held || b.lost; if (fa !== fb) return fa ? -1 : 1;
      return a.d2 - b.d2;
    });
  }
  function tag(r){
    var x = r.x;
    if (x.dir === "up") return (x.hold ? "넘고 " + x.hold + " " : "") + "주식 " + x.fr + "% → " + x.to + "%";
    return "주식 " + x.fr + "%" + (x.to != null ? " → " + x.to + "%" : " → 줄임");
  }
  function money(R){
    var E = window.__ezE; if (!E || !E.mix || !E.next || !/포트/.test(E.mix.src || "")) return "";
    var us = R.filter(function(r){ return reg(r.x) === "us" && r.x.dir === "up"; })[0]; if (!us) return "";
    var s = E.next.steps, now = s[0] && s[0].v, nx = s[1] && s[1].v; if (now == null || nx == null) return "";
    if (us.flip || us.held) return '💰 100만원(💼 기본 포트)이면 미국이 선 위에서 3일 버틸 때 주식 <b>' + now + '만원 → ' + nx + '만원</b>' + (s[2] ? ' <small>(흔들림도 잦아들면 ' + s[2].v + '만원)</small>' : '');
    return '💰 100만원(💼 기본 포트) 주식 <b>' + now + '만원 그대로</b> <small>· 미국 선까지 ' + Math.max(0, us.d2).toFixed(1) + '% 남음' + (us.lost ? ' (오늘 넘은 게 취소)' : '') + '</small>';
  }
  function body(){
    var R = calc(), fl = R.filter(function(r){ return r.flip; }), lo = R.filter(function(r){ return r.lost; });
    var sv = (V > 0 ? "+" : V < 0 ? "−" : "") + Math.abs(V).toFixed(1) + "%", who = RG === "all" ? "모든 시장" : RGN.filter(function(g){ return g[0] === RG; })[0][1];
    var h = '<p class="dl-s">' + (V === 0 ? "다이얼을 끌어 보세요 — 오늘 종가가 지금보다 움직이면 어디가 바뀌는지" :
      who + '이 지금보다 <b>' + sv + '</b> 움직이면 → ' + (fl.length ? '<b class="dl-n">' + fl.length + '곳 바뀜</b>' : '바뀌는 곳 없음') + (lo.length ? ' · ' + lo.map(function(r){ return e(r.x.name); }).join("·") + '은 오늘 넘은 게 취소' : '')) + '</p>';
    var M = money(R); if (M && V !== 0) h += '<p class="dl-m">' + M + '</p>';
    if (V !== 0) h += '<div class="dl-l">' + R.slice(0, Math.max(6, fl.length + 3)).map(function(r){
      var x = r.x, up = x.dir === "up", st = r.held ? "이미 넘음" : r.lost ? "선 아래로 · " + r.d2.toFixed(1) + "% 남음" : r.flip ? (up ? "선 넘음" : "선 아래로") : (up ? Math.max(0, r.d2).toFixed(1) + "% 남음" : r.d2.toFixed(1) + "% 위");
      var mv = r.m === 0 && V !== 0 ? ' <small class="dl-z">안 움직임</small>' : '';
      return '<span class="dl-r' + (r.flip ? " on" : "") + (up ? "" : " dn") + '"><i aria-hidden="true">' + (up ? "↑" : "↓") + '</i><b>' + e(x.name) + mv + '</b><em>' + e(st) + '</em>' + (r.flip || r.held ? '<small class="dl-t">' + e(tag(r)) + '</small>' : r.lost ? '<small class="dl-t dl-lo">오늘 넘은 게 취소 · 주식 ' + x.fr + '% 그대로</small>' : '') + '</span>';
    }).join("") + (R.length > Math.max(6, fl.length + 3) ? '<span class="dl-more">나머지 ' + (R.length - Math.max(6, fl.length + 3)) + '곳은 더 멀어요</span>' : '') + '</div>';
    return h;
  }
  function html(){
    return '<div class="dl" data-noemo="1"><div class="dl-h"><b>🎚 오늘 종가가 이만큼 움직이면?</b><button type="button" class="dl-0" data-dl0="1"' + (V === 0 ? " hidden" : "") + '>0으로</button></div>' +
      '<div class="dl-g" role="group" aria-label="움직일 시장">' + RGN.map(function(g){ return '<button type="button" data-dlg="' + g[0] + '" class="' + (g[0] === RG ? "on" : "") + '">' + g[1] + '</button>'; }).join("") + '</div>' +
      '<div class="dl-in"><span>−5%</span><input type="range" min="-5" max="5" step="0.1" value="' + V + '" aria-label="오늘 종가 움직임(%)"><span>+5%</span></div>' +
      '<div class="dl-b">' + body() + '</div>' +
      '<span class="ez-nt">지금 값에서 그만큼 더 오르내린 채 종가가 나면 · 규칙 그대로 계산 · 미국은 선 넘고 3일 버텨야 몫이 바뀜 · 예측 아님</span></div>';
  }
  function card(){ return document.querySelector("#sayhero .ezq"); }
  function mount(){
    var c = card(); if (!c || !all().length) return;
    var d = c.querySelector(".dl");
    if (!d){ var tmp = document.createElement("div"); tmp.innerHTML = html(); d = tmp.firstChild; var hd = c.querySelector(".ezp-h"); if (hd && hd.nextSibling) c.insertBefore(d, hd.nextSibling); else c.appendChild(d); }
    c.classList.toggle("dl-on", V !== 0);
  }
  function refresh(){
    var c = card(); if (!c) return; var d = c.querySelector(".dl"); if (!d){ mount(); return; }
    d.querySelector(".dl-b").innerHTML = body();
    var z = d.querySelector(".dl-0"); if (z) z.hidden = V === 0;
    [].forEach.call(d.querySelectorAll("[data-dlg]"), function(b){ b.classList.toggle("on", b.dataset.dlg === RG); });
    c.classList.toggle("dl-on", V !== 0);
  }
  document.addEventListener("input", function(ev){
    var t = ev.target; if (!t || !t.closest || !t.closest(".dl-in")) return;
    V = Math.round((+t.value || 0) * 10) / 10; if (Math.abs(V) < 0.05) V = 0; refresh();
  });
  document.addEventListener("click", function(ev){
    if (!ev.target.closest) return;
    var g = ev.target.closest("[data-dlg]"), z = ev.target.closest("[data-dl0]"), any = ev.target.closest(".dl");
    if (!any) return; ev.stopPropagation();
    if (g){ RG = g.dataset.dlg; refresh(); return; }
    if (z){ V = 0; var i = any.querySelector("input[type=range]"); if (i) i.value = 0; refresh(); }
  }, true);
  /* say.js 가 카드를 다시 그리면(innerHTML) 다이얼이 사라짐 → 같은 값으로 다시 붙임 */
  function watch(){ try { var q = 0; new MutationObserver(function(){ if (!q) q = setTimeout(function(){ q = 0; mount(); }, 60); }).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {} setInterval(mount, 2000); mount(); }
  var css = document.createElement("style");
  css.textContent =
    ".dl{border-top:1px solid var(--line);margin-top:8px;padding:10px 0 4px}.dl-h{display:flex;align-items:center;justify-content:space-between;gap:8px}.dl-h b{font-size:15px;font-weight:900}" +
    ".dl-0{font:inherit;font-size:12.5px;font-weight:800;color:var(--acc);background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:4px 12px;min-height:32px;cursor:pointer}" +
    ".dl-g{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}.dl-g button{font:inherit;font-size:12.5px;color:var(--sub);background:none;border:1px solid var(--line);border-radius:999px;padding:4px 11px;min-height:32px;cursor:pointer}.dl-g button.on{color:var(--text);font-weight:800;border-color:var(--acc);background:rgba(37,99,235,.12)}" +
    ".dl-in{display:flex;align-items:center;gap:8px;margin:6px 0}.dl-in span{flex:0 0 auto;font-size:11.5px;color:var(--sub)}.dl-in input{flex:1;min-width:0;height:36px;accent-color:var(--acc);touch-action:pan-y}" +
    ".dl-s{margin:4px 0;font-size:14px;line-height:1.5}.dl-s b{font-weight:900}.dl-n{color:#f0a020}.dl-m{margin:4px 0 6px;font-size:13.5px;line-height:1.5}.dl-m small{color:var(--sub)}" +
    ".dl-l{display:flex;flex-direction:column;gap:4px;margin-top:4px}.dl-r{display:grid;grid-template-columns:22px 1fr auto;align-items:center;column-gap:8px;padding:6px 8px;border-radius:10px;background:var(--panel2);transition:background .2s,box-shadow .2s}" +
    ".dl-r>i{font-style:normal;font-weight:900;color:var(--acc);text-align:center}.dl-r.dn>i{color:#c2620a}.dl-r b{font-size:14px;font-weight:800;min-width:0}.dl-r em{font-style:normal;font-size:13px;font-weight:800;text-align:right;color:var(--sub)}" +
    ".dl-r .dl-z{font-weight:500;font-size:11px;color:var(--sub)}.dl-t{grid-column:2/4;font-size:12px;font-weight:800;color:#f0a020}" +
    ".dl-lo{color:var(--sub)}.dl-r.on{background:rgba(240,160,32,.16);box-shadow:inset 0 0 0 1.5px rgba(240,160,32,.7)}.dl-r.on em{color:#f0a020}.dl-more{font-size:12px;color:var(--sub);padding:2px 8px}" +
    ".ezq.dl-on>.ezq-r,.ezq.dl-on>.ezq-l{display:none}";
  document.head.appendChild(css);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
})();
