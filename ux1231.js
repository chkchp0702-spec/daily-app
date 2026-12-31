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
