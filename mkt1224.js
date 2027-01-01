/* CH Investing — 🧊 12/24 냉정 분석 13차 「🌐 시장 탭」 (사용자 「다 진행해」)
   진단: 한눈에 5.8장 · 같은 13곳이 4번(나머지 11곳·🏁 경주·🧮 한 판·시장별 자세히) · 결론 없음 · 그림 없음 · 「이번 주 신호 없음」 11줄
   넣은 것 (새 판정·새 예측 없음 — say.js 의 window.__ezE(grid·race·ix) 숫자 그대로):
     ① 오늘 시장 한 문장 — 다시 사는 선·줄이는 선 1% 안에 온 시장이 있으면 그게 머리 문장
     ② 🌙 24시간 릴레이 — 미국 → 한국 → 일본 → 중국·홍콩 (시계 기준 · 자료가 오늘 것이 아니면 날짜 표시)
     ③ 🗺 13곳 색 지도 ⇄ 📋 표 — 13곳은 이 카드 한 번만 (색 = 오늘 등락 · 아래 막대 = 주식 몫 · 점선 테두리 = 선에 걸침)
     ④ 📄 시장 한 장 — 타일·줄을 누르면 아래에서 올라옴 (1년 종가 + 50일 평균 + 규칙 선 · 주식 몫 · 바닥 · 이번 주 · 센 업종·종목)
     ⑤ 📈 달라진 것 — 최근 주식 몫이 바뀐 곳 · 힘 순서 닷새 전과 견줌
     ⑥ 🌍 왜 움직였나 나라 탭 — 🇰🇷 는 기존 「오늘 왜 올랐나」 그대로 · 🇺🇸🇯🇵🇨🇳🇭🇰 는 archive/x/trend.json 의 now
     ⑦ 📨 오늘 세계 시장 한 장 — 색 지도 그대로 그림 저장·공유 (앱 이름 없음 · 고객 이름 칸)
   예전 칸(🧮 13곳 한 판·🏁 경주·시장별 자세히)은 지우지 않고 맨 아래 접힌 채 그대로 (split.js 가 저절로 펼치던 것만 끔).
   자료: archive/x/pb_today.json(hist·ladder·orders) · trend.json · live_ix.json(week) — 못 받으면 그 칸만 빠짐
   끄기: index.html 📦list 에서 mkt1224.js 줄 빼고 python3 tools/bundle.py */
(function(){
  var NAT = {kospi: "KR", kosdaq: "KR", sp500: "US", nasdaq: "US", sox: "US", nikkei: "JP", shanghai: "CN", shenzhen: "CN", star50: "CN", chinext: "CN", hsi: "HK", hscei: "HK", hstech: "HK"};
  var NN = {KR: "🇰🇷 한국", US: "🇺🇸 미국", JP: "🇯🇵 일본", CN: "🇨🇳 중국", HK: "🇭🇰 홍콩"};
  var MAPORD = ["kospi", "kosdaq", "sp500", "nasdaq", "sox", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech"];
  var LVT = ["아직 아님", "바닥 근처", "가능성 높아짐", "다지는 중"], LVI = ["⚪", "🟠", "🟡", "🟢"];
  var RG = {A: "크게 오른 뒤 급하게 빠진 자리", B: "하락장 자리", C: "조정 자리", D: "고점 근처"}, BASE = {A: "48~54", B: "50~52", C: "53", D: "56"};
  var PB = null, TR = null, WK = null, VIEW = "map", SORT = 0, WHY = null, LAST = "", SH = null;
  try { VIEW = localStorage.getItem("mk24_view") === "tbl" ? "tbl" : "map"; SORT = +(localStorage.getItem("mk24_sort") || 0) || 0; } catch(_) {}
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (v > 0.049 ? "+" : v < -0.049 ? "−" : "") + a + "%"; }
  function n0(v){ return v == null ? "–" : Number(v).toLocaleString("ko-KR", {maximumFractionDigits: v < 1000 ? 1 : 0}); }
  function won(p){ return (p >= 0 ? "+" : "−") + Math.abs(Math.round(p)) + "만원"; }
  function cl(v){ return v > 0.049 ? "up" : v < -0.049 ? "dn" : ""; }
  function md(s){ var m = /(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? (+m[2]) + "/" + (+m[3]) : (s || ""); }
  function isMkt(){ return document.documentElement.getAttribute("data-hp") === "mkt" && window.cur === "home"; }
  function E_(){ return window.__ezE || null; }
  function G(k){ var E = E_(); if (!E || !E.grid) return null; for (var i = 0; i < E.grid.length; i++) if (E.grid[i].key === k) return E.grid[i]; return null; }

  function get(u){ return fetch(u + "?t=" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); }
  function load(){
    get("archive/x/pb_today.json").then(function(j){ if (j){ PB = j; paint(); } });
    get("archive/x/trend.json").then(function(j){ if (j && j.mk){ TR = j.mk; paint(); } });
    get("archive/x/live_ix.json").then(function(j){ if (j && j.week){ WK = j.week; paint(); } });
  }

  /* 선에 걸친 곳 — 규칙 선(다시 사는 선·줄이는 선)까지 1% 안 */
  function edgeOf(g){
    if (!g || g.share == null) return null;
    if (g.share < 100 && g.dist != null){ if (g.dist <= 0.05) return {t: "선 넘음", d: 0, up: 1}; if (g.dist <= 1) return {t: "선까지 " + g.dist.toFixed(1) + "%", d: g.dist, up: 1}; }
    if (g.share >= 100 && g.ddn != null && g.ddn >= 0 && g.ddn <= 1) return {t: "줄이는 선까지 " + g.ddn.toFixed(1) + "%", d: g.ddn, up: 0};
    return null;
  }
  function head(E){
    var R = (E.race || []), up = [], dn = [];
    R.forEach(function(x){
      if (!x.full && x.dist != null && x.dist <= 1) up.push(x);
      else if (x.full && x.ddn != null && x.ddn >= 0 && x.ddn <= 1) dn.push(x);
    });
    var h = "", s = "";
    if (up.length){
      h = up.slice(0, 3).map(function(x){ return x.name + " " + (x.dist <= 0.05 ? "선 넘음" : x.dist.toFixed(1) + "%"); }).join(" · ") + " — 다시 사는 선 바로 앞";
      s = "오늘 종가가 선 위로 확인되면 규칙상 주식 몫이 늘어요" + (dn.length ? " · " + dn.map(function(x){ return x.name; }).join("·") + "은 줄이는 선 근처" : "");
    } else if (dn.length){
      h = dn.slice(0, 3).map(function(x){ return x.name + " " + x.ddn.toFixed(1) + "%"; }).join(" · ") + " — 줄이는 선 바로 위";
      s = "오늘 종가가 선 아래로 확인되면 규칙상 주식 몫이 줄어요";
    } else if (E.pick){ h = E.pick.h; s = E.pick.s || ""; }
    else { h = E.h1 || ""; s = E.h2 || ""; }
    var g = E.grid || [], nu = 0, nd = 0, ns = 0, ne = 0;
    g.forEach(function(x){ if (x.chg > 0.049) nu++; else if (x.chg < -0.049) nd++; if (x.share > 0) ns++; }); ne = up.length + dn.length;
    return {h: h, s: s, hot: up.length + dn.length > 0, chips: [["오른 곳", nu, "up"], ["내린 곳", nd, "dn"], ["주식 담는 곳", ns, ""], ["선에 걸친 곳", ne, ne ? "hot" : ""]], n: g.length};
  }

  /* 🌙 릴레이 — 시계로만 판단(공휴일은 모름) → 열릴 시간인데 자료가 오늘 것이 아니면 날짜를 그대로 보임 */
  var SES = [["US", "🇺🇸", "미국", "America/New_York", 570, 960, 0, 0, ["sp500"]], ["KR", "🇰🇷", "한국", "Asia/Seoul", 540, 930, 0, 0, ["kospi"]],
             ["JP", "🇯🇵", "일본", "Asia/Tokyo", 540, 930, 690, 750, ["nikkei"]], ["CH", "🇨🇳", "중국·홍콩", "Asia/Shanghai", 570, 960, 720, 780, ["shanghai", "hsi"]]];
  function clock(tz){ try { var p = {}; new Intl.DateTimeFormat("en-US", {timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false}).formatToParts(new Date()).forEach(function(x){ p[x.type] = x.value; });
    return {wd: p.weekday, m: (+p.hour % 24) * 60 + +p.minute}; } catch(x) { return null; } }
  function relay(E){
    var ixm = {}; (E.ix || []).forEach(function(x){ ixm[x.key] = x; });
    return '<div class="mk-rl" aria-label="24시간 릴레이">' + SES.map(function(s){
      var c = clock(s[3]), st = "", on = false;
      if (c){ var wk = c.wd === "Sat" || c.wd === "Sun";
        if (wk) st = "주말"; else if (c.m < s[4]) st = "열기 전"; else if (c.m >= s[5]) st = "마감"; else if (s[6] && c.m >= s[6] && c.m < s[7]) st = "점심"; else { st = "열림"; on = true; } }
      var vs = s[8].map(function(k){ return ixm[k]; }).filter(Boolean);
      if (on && vs.length && vs.every(function(v){ return v.day; })){ on = false; st = "자료 " + vs[0].day; }
      var v = vs.map(function(x){ return '<b class="' + cl(x.chg) + '">' + (vs.length > 1 ? '<i>' + e(x.name.replace("종합", "")) + '</i> ' : '') + sg(x.chg) + '</b>'; }).join("");
      return '<span class="mk-rs' + (on ? " on" : "") + '"><em>' + s[1] + " " + s[2] + '</em><small>' + (on ? '<u></u>' : '') + e(st || "–") + '</small>' + (v || '<b>–</b>') + '</span>';
    }).join('<i class="mk-ra" aria-hidden="true">›</i>') + '</div>';
  }

  /* 🗺 색 지도 */
  function tint(chg){ if (chg == null || Math.abs(chg) < 0.05) return "background:var(--panel2)"; var a = 0.1 + Math.min(3, Math.abs(chg)) / 3 * 0.5; return "background:rgba(" + (chg > 0 ? "229,72,77," : "49,130,246,") + a.toFixed(2) + ")"; }
  function mapHtml(E){
    var h = '<div class="mk-map">';
    MAPORD.forEach(function(k){ var g = G(k); if (!g) return;
      var ed = edgeOf(g), sh = g.share == null ? null : Math.max(0, Math.min(100, g.share));
      h += '<button type="button" class="mk-t' + (k === "kospi" || k === "kosdaq" ? " big" : "") + (ed ? " edge" : "") + '" data-mk24="' + k + '" style="' + tint(g.chg) + '">' +
        '<span class="mk-tn">' + e(g.name) + '</span><b class="' + cl(g.chg) + '">' + sg(g.chg) + '</b>' +
        '<small>' + (ed ? '<em>' + e(ed.t) + '</em>' : sh == null ? "" : "주식 " + sh + "%") + '</small>' +
        '<u aria-hidden="true"><i style="width:' + (sh || 0) + '%"></i></u></button>';
    });
    var old = {}, on = 0; (E.grid || []).forEach(function(g){ if (g.day){ old[g.day] = 1; on++; } });
    h += '<span class="mk-lg"><span><i class="a"></i>오름 <i class="b"></i>내림</span><span><i class="c"></i>주식 몫</span><span><i class="d"></i>선에 걸침</span></span></div>';
    if (on) h += '<span class="mk-nt">🕘 ' + on + '곳은 오늘 값이 아직 없어 ' + e(Object.keys(old).sort().join("·")) + ' 종가 등락이에요 (누르면 날짜가 보여요)</span>';
    return h;
  }
  var SORTS = ["선 가까운 순", "등락", "주식 몫", "🎲 이익%"];
  function tblHtml(E){
    var A = (E.grid || []).slice();
    A.sort(function(a, b){
      if (SORT === 1) return (b.chg == null ? -99 : b.chg) - (a.chg == null ? -99 : a.chg);
      if (SORT === 2) return (b.share || 0) - (a.share || 0) || a.i - b.i;
      if (SORT === 3) return (b.up6 == null ? -1 : b.up6) - (a.up6 == null ? -1 : a.up6);
      var fa = a.share >= 100, fb = b.share >= 100; if (fa !== fb) return fa ? 1 : -1;
      return (a.dist == null ? 999 : a.dist) - (b.dist == null ? 999 : b.dist) || a.i - b.i;
    });
    var h = '<div class="mk-ss" role="tablist">' + SORTS.map(function(n, i){ return '<button type="button" role="tab" aria-selected="' + (i === SORT) + '" class="' + (i === SORT ? "on" : "") + '" data-mk24s="' + i + '">' + n + '</button>'; }).join("") + '</div>' +
      '<div class="mk-r mk-rh" aria-hidden="true"><span>시장</span><span>오늘</span><span>주식 몫</span><span>' + (SORT === 3 ? "6개월 이익" : "선까지") + '</span></div>';
    h += A.map(function(g){
      var ed = edgeOf(g), last = SORT === 3 ? (g.up6 == null ? "–" : Math.round(g.up6) + "%") : g.share >= 100 ? (g.ddn != null ? "위 " + Math.max(0, g.ddn).toFixed(1) + "%" : "다 담음") : g.dist == null ? "–" : g.dist <= 0.05 ? "넘음" : g.dist.toFixed(1) + "%";
      return '<button type="button" class="mk-r' + (ed ? " edge" : "") + '" data-mk24="' + g.key + '"><span class="mk-n"><b>' + e(g.name) + '</b>' + (g.lv != null ? '<small>' + LVI[g.lv] + " " + LVT[g.lv] + '</small>' : '') + '</span>' +
        '<span class="mk-c ' + cl(g.chg) + '">' + sg(g.chg) + (g.day ? '<i>' + e(g.day) + '</i>' : '') + '</span>' +
        '<span class="mk-s"><b>' + (g.share == null ? "–" : g.share + "%") + '</b><u><i style="width:' + Math.max(0, Math.min(100, g.share || 0)) + '%"></i></u></span>' +
        '<span class="mk-d">' + e(last) + '</span></button>';
    }).join("");
    return h;
  }
  function weekOf(k){
    if (!WK) return null;
    var kk = k === "sp500" ? "us" : k, mk = (WK.mk || {})[kk], kr = (k === "kospi" || k === "kosdaq") && WK[k] && WK[k].alike;
    if (kr){ var on = []; if (WK.d2) on.push("S&P500 닷새 " + sg(WK.sp.chg5)); if (WK.d5) on.push("미 반도체 닷새 " + sg(WK.sox.chg5));
      if (on.length) return {on: 1, t: "🌤 이번 주 위쪽 우세", s: on.join(" · ") + " → 비슷한 자리에서 닷새 뒤 오른 날 100번 중 " + (WK.d2 ? "55~68" : "54~59") + "번 (평소 46~50번)"};
      return {on: 0, t: "⛅ 이번 주 신호 없음", s: "S&P500 닷새 " + sg(WK.sp.chg5) + " · 미 반도체 닷새 " + sg(WK.sox.chg5) + " — 반반 쪽"}; }
    if (!mk || !RG[mk.rg]) return null;
    return {on: 0, t: "⛅ 이번 주 검증된 신호 없음", s: "고점에서 " + Math.abs(Math.round(mk.dd)) + "% 내려온 " + RG[mk.rg] + " · 이런 자리에서 닷새 뒤 오른 날 100번 중 " + BASE[mk.rg] + "번"};
  }
  function weekLine(E){
    if (!WK) return "";
    var on = [], off = 0; (E.grid || []).forEach(function(g){ if (g.key === "nasdaq") return; var w = weekOf(g.key); if (!w) return; if (w.on) on.push(g.name); else off++; });
    if (!on.length) return '<p class="mk-wk">⛅ 이번 주 검증된 신호가 켜진 시장은 없어요</p>';
    var w = weekOf(NAT[on[0]] ? on[0] : "kospi") || weekOf("kospi");
    return '<p class="mk-wk on"><b>🌤 이번 주 위쪽 우세 · ' + e(on.join("·")) + '</b>' + (w ? e(w.s) : "") + '<small>한국에서만 검증 통과 · 나머지 ' + off + '곳은 신호 없음 · 규칙은 그대로 · 앞날 보장 아님</small></p>';
  }

  /* 📈 달라진 것 */
  function rankAt(off){   // pb_today.py ladder_now 와 같은 식 — (3·6·12개월 수익률) ÷ 3
    if (!PB || !PB.hist) return null; var L = [];
    MAPORD.forEach(function(k){ var c = PB.hist[k] && PB.hist[k].c; if (!c) return; var n = c.length - 1 - off; if (n - 252 < 0) return;
      L.push({k: k, s: ((c[n] / c[n - 63] - 1) + (c[n] / c[n - 126] - 1) + (c[n] / c[n - 252] - 1)) / 3}); });
    if (L.length < 10) return null; L.sort(function(a, b){ return b.s - a.s; }); var o = {}; L.forEach(function(x, i){ o[x.k] = i + 1; }); return o;
  }
  function diffHtml(E){
    if (!PB) return "";
    var rows = [], nm = function(k){ var g = G(k); return g ? g.name : k; };
    try { var td = new Date(), lim = new Date(td.getTime() - 8 * 864e5).toISOString().slice(0, 10);
      var gp = {}, gk = [];
      ((PB.orders && PB.orders.last) || []).filter(function(o){ return o.d >= lim; }).forEach(function(o){ var k = o.d + "|" + o.from + "|" + o.to; if (!gp[k]){ gp[k] = {o: o, n: []}; gk.push(k); } gp[k].n.push(nm(o.k)); });
      gk.slice(0, 3).forEach(function(k){ var o = gp[k].o;
        rows.push('<span class="mk-df"><em class="' + (o.to > o.from ? "up" : "dn") + '">' + (o.to > o.from ? "늘림" : "줄임") + '</em><span><b>' + e(gp[k].n.join(" · ")) + '</b> 주식 몫 ' + o.from + '% → ' + o.to + '%</span><small>' + md(o.d) + '</small></span>'); });
    } catch(x) {}
    try { var a = rankAt(0), b = rankAt(5), L = PB.ladder && PB.ladder.rows, same = a && L && L.every(function(r){ return a[r.k] === r.rank; });
      if (a && b && same){ var mv = MAPORD.filter(function(k){ return a[k] && b[k] && a[k] !== b[k]; }).map(function(k){ return {k: k, a: a[k], b: b[k]}; }).sort(function(x, y){ return Math.abs(y.b - y.a) - Math.abs(x.b - x.a); }).slice(0, 3);
        if (mv.length) mv.forEach(function(m){ rows.push('<span class="mk-df"><em class="' + (m.a < m.b ? "up" : "dn") + '">' + (m.a < m.b ? "▲" : "▼") + '</em><span><b>' + e(nm(m.k)) + '</b> 힘 순서 ' + m.b + '위 → ' + m.a + '위</span></span>'); });
        else rows.push('<span class="mk-df"><em>＝</em>힘 순서는 닷새 전과 같아요 <small>1위 ' + e(nm(L[0].k)) + '</small></span>'); }
    } catch(x) {}
    if (!rows.length) return "";
    return '<div class="mk-card"><div class="mk-hh"><b>📈 달라진 것</b><span>최근 일주일</span></div>' + rows.join("") + '<span class="mk-nt">힘 순서 = 3·6·12개월 수익률 평균으로 줄 세운 것 · 닷새 전과 견줌 (사실 표시 · 규칙 아님)</span></div>';
  }

  /* 🌍 왜 움직였나 나라 탭 */
  function whyDefault(){ var c = clock("Asia/Seoul"); return c && c.m < 540 ? "US" : "KR"; }
  function whyHtml(){
    var cur = WHY || whyDefault(), tabs = ["KR", "US", "JP", "CN", "HK"];
    document.documentElement.setAttribute("data-mkwhy", cur);
    var h = '<div class="mk-card mk-why' + (cur === "KR" ? " kr" : "") + '"><div class="mk-hh"><b>🌍 왜 움직였나</b><span>나라를 골라요</span></div><div class="mk-wt" role="tablist">' + tabs.map(function(k){ return '<button type="button" role="tab" aria-selected="' + (k === cur) + '" class="' + (k === cur ? "on" : "") + '" data-mk24w="' + k + '">' + NN[k] + '</button>'; }).join("") + '</div>';
    if (cur !== "KR"){
      var N = TR && TR[cur] && TR[cur].now;
      if (!N) h += '<p class="mk-nt">아직 자료를 못 받았어요</p>';
      else {
        var us = cur === "US", nm = function(s){ return e(s.n) + (us && s.s ? ' <i>' + e(s.s) + '</i>' : '') + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b>'; };
        h += '<p class="mk-wx"><b>' + e(N.ix || "") + ' <span class="' + cl(N.chg) + '">' + sg(N.chg) + '</span></b><small>' + md(N.date) + " " + e(N.t || "") + ' 기준</small></p>';
        if ((N.top || []).length) h += '<div class="mk-w"><small>잘 나간 업종</small><p>' + N.top.slice(0, 3).map(function(s){ return '<span>' + e(s.n) + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b>' + ((s.big || []).length ? '<em>' + s.big.slice(0, 2).map(nm).join(" · ") + '</em>' : '') + '</span>'; }).join("") + '</p></div>';
        if ((N.bot || []).length) h += '<div class="mk-w"><small>부진한 업종</small><p>' + N.bot.slice(0, 3).map(function(s){ return '<span>' + e(s.n) + ' <b class="' + cl(s.r) + '">' + sg(s.r) + '</b></span>'; }).join("") + '</p></div>';
        h += '<span class="mk-nt">업종 = 시가총액 큰 30종목의 오늘 하루 가운데값 · 이유를 지어내지 않고 움직인 곳만 보여요</span>';
      }
    }
    return h + '</div>';
  }

  function html(E){
    var H = head(E), top = document.querySelector("#sayhero .say-top span"), when = top ? top.textContent : "";
    var h = '<div class="mk-card mk-top' + (H.hot ? " hot" : "") + '"><span class="mk-when">' + e(when) + '</span><p class="mk-h1">' + e(H.h) + '</p>' + (H.s ? '<p class="mk-h2">' + e(H.s) + '</p>' : '') +
      '<div class="mk-ch">' + H.chips.map(function(c){ return '<span class="' + c[2] + '"><b>' + c[1] + '</b>' + c[0] + '</span>'; }).join("") + '</div>' + relay(E) + '</div>';
    h += '<div class="mk-card"><div class="mk-hh"><b>' + H.n + '곳 한 판</b><span class="mk-vs"><button type="button" class="' + (VIEW === "map" ? "on" : "") + '" data-mk24v="map">🗺 지도</button><button type="button" class="' + (VIEW === "tbl" ? "on" : "") + '" data-mk24v="tbl">📋 표</button></span></div>' +
      (VIEW === "map" ? mapHtml(E) : tblHtml(E)) + weekLine(E) +
      '<div class="mk-ft"><span class="mk-nt">칸을 누르면 그 시장 한 장 · 주식 몫은 규칙상(종가 기준)</span><button type="button" data-mk24img="1">📨 고객에게 한 장</button></div></div>';
    h += diffHtml(E) + whyHtml();
    return h;
  }
  function paint(){
    try {
      var E = E_(), main = document.getElementById("main"), sh = document.getElementById("sayhero"), box = document.getElementById("mk24");
      if (!isMkt() || !E || !E.grid || !E.grid.length || !main || !sh || sh.parentNode !== main){ if (box && box.parentNode && !isMkt()) box.style.display = "none"; return; }
      if (!box){ box = document.createElement("section"); box.id = "mk24"; box.className = "no-clp"; box.setAttribute("data-noemo", "1"); }
      box.style.display = "";
      if (box.parentNode !== main || box.nextElementSibling !== sh) main.insertBefore(box, sh);
      /* 🩹 12/31 13곳 → 시황(다른 탭) → 13곳 으로 돌아오면 맨 위 카드와 13곳 지도가 통째로 안 보이던 고장(12/24부터):
         다른 탭에 가면 이 칸이 지워지고 돌아올 때 새로 만드는데, 「글이 지난번과 같으면 안 그림」에 걸려 빈 칸으로 남았음 → 칸이 비어 있으면 같아도 그림 */
      var h = html(E); if (h !== LAST || !box.firstChild){ box.innerHTML = h; LAST = h; }
    } catch(x) { try { console.warn("mk24", x); } catch(_) {} }
  }

  /* 📄 시장 한 장 */
  function chart(g){
    var H = PB && PB.hist && PB.hist[g.key], c = H && H.c; if (!c || c.length < 60) return "";
    var W = 340, Hh = 150, n = c.length, ma = [], s = 0;
    for (var i = 0; i < n; i++){ s += c[i]; if (i >= 50) s -= c[i - 50]; ma.push(i >= 49 ? s / 50 : null); }
    var lo = Math.min.apply(null, c), hi = Math.max.apply(null, c), L = g.line, useL = L > 0 && !(g.key === "nasdaq") && L > lo * 0.8 && L < hi * 1.2 && Math.abs(c[n - 1] / (g.line / (1 + (g.share >= 100 ? -(g.ddn || 0) : (g.dist || 0)) / 100)) - 1) < 0.06;
    if (useL){ lo = Math.min(lo, L); hi = Math.max(hi, L); }
    var pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
    var X = function(i){ return (i / (n - 1) * (W - 4) + 2).toFixed(1); }, Y = function(v){ return (Hh - 4 - (v - lo) / (hi - lo) * (Hh - 8)).toFixed(1); };
    var p = c.map(function(v, i){ return (i ? "L" : "M") + X(i) + " " + Y(v); }).join(""), pm = "", st = 0;
    ma.forEach(function(v, i){ if (v == null) return; pm += (st++ ? "L" : "M") + X(i) + " " + Y(v); });
    var up = c[n - 1] >= c[0], col = up ? "#e5484d" : "#3182f6";
    return '<div class="mk-cv"><svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="최근 1년 종가"><path d="' + p + 'L' + X(n - 1) + ' ' + Hh + 'L' + X(0) + ' ' + Hh + 'Z" fill="' + col + '" opacity=".08"/>' +
      '<path d="' + pm + '" fill="none" stroke="#f2a93b" stroke-width="1.4"/><path d="' + p + '" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      (useL ? '<line x1="2" x2="' + (W - 2) + '" y1="' + Y(L) + '" y2="' + Y(L) + '" stroke="currentColor" stroke-width="1.2" stroke-dasharray="5 4"/>' : '') +
      '<circle cx="' + X(n - 1) + '" cy="' + Y(c[n - 1]) + '" r="3.5" fill="' + col + '"/></svg>' +
      '<span class="mk-cl"><i style="background:' + col + '"></i>종가 <i style="background:#f2a93b"></i>50일 평균' + (useL ? ' <i class="dash"></i>' + (g.share >= 100 ? "줄이는 선 " : "다시 사는 선 ") + n0(L) : '') + '<small>' + md(H.d && H.d[0]) + ' ~ ' + md(H.last) + '</small></span></div>';
  }
  /* 🎨 1/1 사용자 「모든 시장 · 쉽게 · 우와~~~ 소리 · 중학생도 이해하기 쉽게」 — 📄 시장 한 장(13곳 공통)을 글줄 대신 그림으로 (숫자·판정은 say.js __ezE.grid 그대로 · 새 계산 없음)
     ① 한마디 판정 + 배터리(주식 몫) ② 🏁 선까지 거리 길 ③ 1년 그림 ④ 🔦 바닥인가요? 4칸 계단 ⑤ 🎲 10번 중 몇 번(점) + 100만원 상자 ⑥ 🥊 맞대결 ⑦ 이번 주 ⑧ 센 업종·종목 */
  function w7(p){ var a = 100 + (+p || 0), t = Math.abs(a) >= 1000 ? a.toFixed(0) : a.toFixed(1); return t.replace(/\.0$/, "") + "만원"; }
  function sheetHtml(k){
    var g = G(k); if (!g) return "";
    var N = NAT[k], T = TR && TR[N], w = weekOf(k), ed = edgeOf(g), sh = g.share, full = sh != null && sh >= 100, none = sh != null && sh <= 0;
    var h = '<div class="mk-sh-h"><div><b>' + e(g.name) + '</b><small>' + (NN[N] || "") + (g.day ? " · " + e(g.day) + " 종가" : "") + '</small></div><span class="' + cl(g.chg) + '">' + sg(g.chg) + '</span><button type="button" data-mk24x="1" aria-label="닫기">✕</button></div>';
    /* ① 판정 + 배터리 */
    if (sh != null){
      var vk = full ? "ok" : none ? "rest" : "half", seg = Math.max(0, Math.min(4, Math.round(sh / 25))), bt = "";
      for (var i = 0; i < 4; i++) bt += '<i class="' + (i < seg ? "on" : "") + '"></i>';
      h += '<div class="m7-vd ' + vk + '"><div class="m7-bt" aria-hidden="true">' + bt + '</div><p><b>' + (full ? "지금은 주식을 다 담는 때예요" : none ? "지금은 쉬는 때예요" : "지금은 " + sh + "%만 담는 때예요") + '</b>' +
        '<small>' + (full ? "지수가 기준선 위에 있어요 · 규칙상 주식 100%" : none ? "지수가 기준선 아래에 있어요 · 규칙상 주식 0%(전부 현금)" : "아직 기준선 아래예요 · 규칙상 주식 " + sh + "% · 나머지는 현금") + '</small></p></div>';
    }
    /* ② 선까지 거리 */
    var up = !full && g.dist != null, dn = full && g.ddn != null && g.ddn >= 0, dv = up ? g.dist : dn ? g.ddn : null;
    if (dv != null && g.line){
      var pos = Math.max(6, Math.min(94, 94 - Math.min(dv, 20) / 20 * 84));   // 선에 가까울수록 오른쪽(깃발 쪽)
      h += '<div class="m7-rd' + (ed ? " hot" : "") + (dn ? " dn" : "") + '"><p class="t">' + (dn ? "🛡 줄이는 선까지" : "🏁 다시 사는 선까지") + (ed ? ' <em>바로 앞</em>' : '') + '</p>' +
        '<p class="big">' + (dv <= 0.05 ? (dn ? "선에 닿았어요" : "선을 넘었어요") : (dn ? '<b>' + dv.toFixed(1) + '%</b> 더 내리면 주식을 줄여요' : '<b>' + dv.toFixed(1) + '%</b> 더 오르면 ' + (g.nxt != null && g.nxt < 100 ? "더 사요" : "다시 사요"))) + '</p>' +
        '<div class="rail" aria-hidden="true"><u style="width:' + pos.toFixed(0) + '%"></u><i class="me" style="left:' + pos.toFixed(0) + '%">' + (dn ? "🏃" : "🏃") + '</i><i class="fl">' + (dn ? "🛡" : "🏁") + '</i></div>' +
        '<p class="ends"><span>지금</span><span>' + (dn ? "줄이는 선 " : "다시 사는 선 ") + '<b>' + n0(g.line) + '</b></span></p>' +
        '<p class="s">' + e(g.when || "") + (g.hold && String(g.when || "").indexOf(g.hold) < 0 ? " · " + e(g.hold) : "") + (g.mdays && g.mdays.n ? " · 요즘 속도면 약 " + g.mdays.n + "거래일" + (g.mdays.d ? "(" + md(g.mdays.d) + "쯤)" : "") : "") + (g.us ? " · S&P500·나스닥100은 한 묶음 규칙(선은 S&P500 기준)" : "") + '</p></div>';
    } else if (g.when) h += '<p class="mk-sl' + (ed ? " hot" : "") + '"><em>🔓 ' + (full ? "줄이는 때" : "다시 사는 때") + '</em>' + e(g.when) + (g.far ? '<small>' + e(g.far) + '</small>' : '') + '</p>';
    h += chart(g);
    /* ④ 바닥인가요? */
    if (g.lv != null){ var st = ""; for (var j = 0; j < 4; j++) st += '<span class="' + (j === g.lv ? "on" : j < g.lv ? "past" : "") + '"><i>' + LVI[j] + '</i>' + LVT[j] + '</span>';
      h += '<div class="m7-bx"><p class="t">🔦 바닥인가요?</p><p class="m7-st">' + st + '</p></div>'; }
    /* ⑤ 지금 같은 날에 샀다면 */
    if (g.up6 != null){ var n10 = Math.round(g.up6 / 10), dots = "", gk = g.up6 >= 60 ? "g" : g.up6 < 50 ? "b" : "";
      for (var q = 0; q < 10; q++) dots += '<i class="' + (q < n10 ? "" : "x") + '"></i>';
      h += '<div class="m7-bx"><p class="t">🎲 과거에 지금 같은 날 100만원을 넣었다면 <small>6개월 뒤</small></p><p class="m7-dt" aria-hidden="true">' + dots + '</p>' +
        '<p class="m7-dc"><b>10번 중 ' + n10 + '번</b> 이익이었어요 <em class="' + gk + '">' + (g.up6 >= 60 ? "꽤 괜찮은 자리" : g.up6 < 50 ? "반반보다 불리한 자리" : "동전 던지기와 비슷") + '</em></p>' +
        '<p class="m7-wn">' + (g.r6 != null ? '<span class="' + cl(g.r6) + '"><small>6개월 뒤 보통</small><b>' + w7(g.r6) + '</b></span>' : '') + (g.m6 != null ? '<span class="dn"><small>도중 가장 힘들 때</small><b>' + w7(g.m6) + '</b></span>' : '') +
        (g.broke != null ? '<span><small>저점을 또 깬 적</small><b>10번 중 ' + Math.round(g.broke / 10) + '번</b></span>' : '') + '</p>' +
        ((g.n6 || g.pool) ? '<p class="s">' + (g.n6 ? "지난 " + (g.yrs ? g.yrs + "년 동안 " : "") + "같은 판정이던 " + Number(g.n6).toLocaleString() + "번을 모은 숫자" : "") + (g.pool ? (g.n6 ? " · " : "") + "13곳을 합친 숫자" : "") + '</p>' : '') + '</div>'; }
    /* ⑥ 맞대결 */
    if (g.duel && g.duel.c){ var a = g.duel.c.now, b = g.duel.c.wait, aw = a.avg >= b.avg;
      h += '<div class="m7-bx"><p class="t">🥊 지금 바로 사기 vs 선 넘길 기다리기 <small>100만원 · 6개월</small></p><p class="m7-du"><span class="' + (aw ? "win" : "") + '"><small>' + (aw ? "👑 " : "") + '지금 바로 사기</small><b class="' + cl(a.avg) + '">' + w7(a.avg) + '</b><small>도중 ' + w7(a.dip) + '까지</small></span>' +
        '<span class="' + (aw ? "" : "win") + '"><small>' + (aw ? "" : "👑 ") + '기다렸다 사기</small><b class="' + cl(b.avg) + '">' + w7(b.avg) + '</b><small>도중 ' + w7(b.dip) + '까지</small></span></p></div>'; }
    if (w) h += '<p class="m7-nw' + (w.on ? " good" : "") + '"><b>' + e(w.t) + '</b>' + e(w.s) + '</p>';
    if (T){
      var us = N === "US", ld = (T.lead || []).slice(0, 3), sk = (T.stk || []).slice(0, 3);
      if (ld.length || sk.length){
        h += '<div class="mk-st"><div class="mk-hh"><b>' + (NN[N] || "") + ' 센 업종 · 센 종목</b><span>3개월 수익률</span></div>';
        if (ld.length) h += '<p>' + ld.map(function(s){ return '<span>' + (s.icon || "") + " " + e(s.name) + ' <b class="' + cl(s.m && s.m[1]) + '">' + sg(s.m && s.m[1], 0) + '</b></span>'; }).join("") + '</p>';
        if (sk.length) h += '<p>' + sk.map(function(s){ return '<span>' + e(s.n) + (us && s.s ? '<i>' + e(s.s) + '</i>' : '') + ' <b class="' + cl(s.r3) + '">' + sg(s.r3, 0) + '</b></span>'; }).join("") + '</p>';
        h += '<span class="mk-nt">나라 기준(지수별 아님) · 추세가 이어지는 곳 · 매수 추천 아님' + (none ? " · 이 시장은 규칙상 쉬는 중" : "") + '</span></div>';
      }
    }
    h += '<div class="mk-sb"><button type="button" data-ezrace="' + (k === "nasdaq" ? "nasdaq" : k) + '" data-mk24x="1">판정 자세히 (예전 13곳 한 판) ›</button><button type="button" class="pri" data-mk24x="1">닫기</button></div>' +
      '<span class="mk-nt">참고용 · 과거 비율이며 앞날 보장 아님 · 투자 판단과 책임은 본인에게</span>';
    return h;
  }
  function openSheet(inner, cls){
    closeSheet();
    SH = document.createElement("div"); SH.id = "mk24sh"; SH.className = cls || "";
    SH.innerHTML = '<div class="mk-shb" role="dialog" aria-modal="true">' + inner + '</div>';
    document.body.appendChild(SH); document.documentElement.classList.add("mk24-lock");
    requestAnimationFrame(function(){ if (SH) SH.classList.add("on"); });
  }
  function closeSheet(){ if (SH && SH.parentNode) SH.parentNode.removeChild(SH); SH = null; document.documentElement.classList.remove("mk24-lock"); }

  /* 📨 오늘 세계 시장 한 장 (그림) */
  function drawImg(name){
    var E = E_(); if (!E) return null;
    var W = 1080, Hh = 1560, c = document.createElement("canvas"); c.width = W; c.height = Hh; var x = c.getContext("2d");
    var ff = (getComputedStyle(document.body).fontFamily || "sans-serif");
    function f(w, s){ x.font = w + " " + s + "px " + ff; }
    function rr(a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function wrap(t, a, b, mw, lh, max){ var ws = String(t).split(" "), ln = "", n = 0; for (var i = 0; i < ws.length; i++){ var tt = ln ? ln + " " + ws[i] : ws[i]; if (x.measureText(tt).width > mw && ln){ x.fillText(ln, a, b); b += lh; ln = ws[i]; if (++n >= max - 1){ ln = ws.slice(i).join(" "); break; } } else ln = tt; } if (ln) x.fillText(ln, a, b, mw); return b + lh; }
    x.fillStyle = "#f4f6fa"; x.fillRect(0, 0, W, Hh);
    var H = head(E), d = new Date(), y = 96;
    x.fillStyle = "#6b7684"; f(600, 30); x.fillText(d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + " 기준", 60, y);
    y += 70; x.fillStyle = "#191f28"; f(800, 60); x.fillText((name ? name + "님께 · " : "") + "오늘 세계 시장 한 장", 60, y, W - 120);
    y += 64; f(700, 36); x.fillStyle = "#333d4b"; y = wrap(H.h, 60, y, W - 120, 48, 2);
    f(500, 28); x.fillStyle = "#6b7684"; x.fillText(H.chips.map(function(c){ return c[0] + " " + c[1]; }).join("  ·  "), 60, y + 4); y += 44;
    var gx = 60, gw = W - 120, gap = 16, cols = 3, tw = (gw - gap * (cols - 1)) / cols, th = 190, col = 0;
    function tile(g, a, b, w, h){
      var ch = g.chg, al = ch == null || Math.abs(ch) < 0.05 ? 0 : 0.14 + Math.min(3, Math.abs(ch)) / 3 * 0.5;
      rr(a, b, w, h, 22); x.fillStyle = "#fff"; x.fill(); if (al){ x.fillStyle = "rgba(" + (ch > 0 ? "229,72,77," : "49,130,246,") + al.toFixed(2) + ")"; x.fill(); }
      if (edgeOf(g)){ x.save(); x.setLineDash([12, 8]); x.lineWidth = 4; x.strokeStyle = "#191f28"; rr(a + 2, b + 2, w - 4, h - 4, 20); x.stroke(); x.restore(); }
      x.fillStyle = "#191f28"; f(700, 32); x.fillText(g.name, a + 22, b + 50, w - 44);
      f(800, 56); x.fillStyle = ch > 0.049 ? "#d92c33" : ch < -0.049 ? "#1b64da" : "#333d4b"; x.fillText(sg(ch).replace("−", "-"), a + 22, b + 114, w - 44);
      f(500, 25); x.fillStyle = "#4e5968"; x.fillText("주식 몫 " + (g.share == null ? "–" : g.share + "%") + (g.day ? "  ·  " + g.day + " 종가" : ""), a + 22, b + 152, w - 44);
      rr(a + 20, b + h - 22, w - 40, 8, 4); x.fillStyle = "rgba(0,0,0,.12)"; x.fill();
      if (g.share > 0){ rr(a + 20, b + h - 22, (w - 40) * Math.min(100, g.share) / 100, 8, 4); x.fillStyle = "#191f28"; x.fill(); }
    }
    var bw = (gw - gap) / 2; ["kospi", "kosdaq"].forEach(function(k, i){ var g = G(k); if (g) tile(g, gx + i * (bw + gap), y, bw, th); }); y += th + gap;
    MAPORD.slice(2).forEach(function(k){ var g = G(k); if (!g) return; tile(g, gx + col * (tw + gap), y, tw, th); if (++col >= cols){ col = 0; y += th + gap; } });
    if (col) y += th + gap;
    y += 22; f(500, 26); x.fillStyle = "#6b7684";
    x.fillText("색 = 오늘 오름(빨강)·내림(파랑)  ·  아래 막대 = 규칙상 주식 몫  ·  점선 = 규칙 선에 걸친 시장", 60, y, W - 120); y += 44;
    if (H.s){ f(600, 30); x.fillStyle = "#333d4b"; y = wrap("👉 " + H.s, 60, y + 6, W - 120, 42, 2); }
    f(500, 22); x.fillStyle = "#8b95a1"; x.fillText("참고용 자료이며 투자 권유가 아닙니다. 투자 판단과 책임은 본인에게 있습니다. 주식 몫은 종가 기준 규칙이며 앞날을 보장하지 않습니다.", 60, Hh - 44, W - 120);
    return c;
  }
  function imgSheet(){
    var nm = ""; try { nm = localStorage.getItem("mk24_cust") || ""; } catch(_) {}
    openSheet('<div class="mk-sh-h"><div><b>📨 오늘 세계 시장 한 장</b><small>앱 이름 없이 · 그림으로 저장·공유</small></div><button type="button" data-mk24x="1" aria-label="닫기">✕</button></div>' +
      '<label class="mk-in">고객 이름 (비워 둬도 돼요)<input id="mk24nm" type="text" maxlength="12" placeholder="예: 김○○" value="' + e(nm) + '"></label>' +
      '<div id="mk24pv" class="mk-pv"></div><div class="mk-sb"><button type="button" data-mk24mk="1">다시 만들기</button><button type="button" class="pri" data-mk24sv="1">저장·공유</button></div>' +
      '<span class="mk-nt">고객에게 보내기 전에 회사 심의·준법 기준을 확인하세요 · 주식 몫은 이 앱의 규칙 표시예요</span>', "img");
    mkImg();
  }
  var CV = null;
  function mkImg(){ var i = document.getElementById("mk24nm"), nm = i ? i.value.trim() : ""; try { localStorage.setItem("mk24_cust", nm); } catch(_) {}
    CV = drawImg(nm); var pv = document.getElementById("mk24pv"); if (pv && CV){ pv.innerHTML = ""; var im = new Image(); im.alt = "오늘 세계 시장 한 장"; im.src = CV.toDataURL("image/png"); pv.appendChild(im); } }
  function saveImg(){
    if (!CV) return;
    var done = function(b){
      var fn = "세계시장_" + new Date().toISOString().slice(0, 10) + ".png";
      try { var fl = new File([b], fn, {type: "image/png"}); if (navigator.canShare && navigator.canShare({files: [fl]})){ navigator.share({files: [fl]}).catch(function(){}); return; } } catch(x) {}
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    };
    try { CV.toBlob(function(b){ if (b) done(b); }, "image/png"); } catch(x) {}
  }

  document.addEventListener("click", function(ev){
    var t = ev.target; if (!t || !t.closest) return;
    var b;
    if (SH && t === SH){ closeSheet(); return; }
    if ((b = t.closest("[data-mk24x]"))){ var keep = b.hasAttribute("data-ezrace"); closeSheet(); if (!keep) ev.stopPropagation(); return; }
    if ((b = t.closest("[data-mk24mk]"))){ ev.stopPropagation(); mkImg(); return; }
    if ((b = t.closest("[data-mk24sv]"))){ ev.stopPropagation(); saveImg(); return; }
    if ((b = t.closest("[data-mk24v]"))){ ev.stopPropagation(); VIEW = b.getAttribute("data-mk24v"); try { localStorage.setItem("mk24_view", VIEW); } catch(_) {} paint(); return; }
    if ((b = t.closest("[data-mk24s]"))){ ev.stopPropagation(); SORT = +b.getAttribute("data-mk24s") || 0; try { localStorage.setItem("mk24_sort", String(SORT)); } catch(_) {} paint(); return; }
    if ((b = t.closest("[data-mk24w]"))){ ev.stopPropagation(); WHY = b.getAttribute("data-mk24w"); paint(); return; }
    if ((b = t.closest("[data-mk24img]"))){ ev.stopPropagation(); imgSheet(); return; }
    if ((b = t.closest("[data-mk24]"))){ ev.stopPropagation(); var h = sheetHtml(b.getAttribute("data-mk24")); if (h) openSheet(h); return; }
  }, true);
  document.addEventListener("keydown", function(ev){ if (ev.key === "Escape" && SH) closeSheet(); });
  window.addEventListener("hashchange", function(){ closeSheet(); });

  var st = document.createElement("style");
  st.textContent =
    "#mk24{order:-1;display:flex;flex-direction:column;gap:12px;margin:0 0 12px}" +
    ".mk-card{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:14px 15px 12px;min-width:0}" +
    ".mk-top.hot{border-color:#f08c2e;box-shadow:0 0 0 2px rgba(240,140,46,.16)}" +
    ".mk-when{display:block;font-size:12.5px;color:var(--sub);margin-bottom:4px}" +
    ".mk-h1{margin:0;font-size:20px;font-weight:900;line-height:1.38;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}.mk-h2{margin:5px 0 0;font-size:14px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".mk-ch{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0 10px}.mk-ch span{background:var(--panel2);border-radius:12px;padding:7px 4px 6px;text-align:center;font-size:11.5px;color:var(--sub);line-height:1.3;white-space:nowrap}.mk-ch b{display:block;font-size:19px;font-weight:900;color:var(--text)}.mk-ch .up b{color:#e5484d}.mk-ch .dn b{color:#3182f6}.mk-ch .hot{background:rgba(240,140,46,.16)}.mk-ch .hot b{color:#c2620a}" +
    ".mk-rl{display:flex;align-items:stretch;gap:2px;border-top:1px solid var(--line);padding-top:10px}.mk-rs{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:1px;padding:5px 4px;border-radius:10px;text-align:center}.mk-rs.on{background:rgba(34,160,90,.12)}" +
    ".mk-rs em{font-style:normal;font-size:12px;font-weight:800;white-space:nowrap}.mk-rs small{font-size:11px;color:var(--sub);white-space:nowrap}.mk-rs.on small{color:#178a4c;font-weight:800}.mk-rs small u{display:inline-block;width:6px;height:6px;border-radius:50%;background:#22a05a;margin-right:3px;vertical-align:1px;animation:mk24p 1.6s infinite}" +
    ".mk-rs b{font-size:13px;font-weight:900;white-space:nowrap;line-height:1.35}.mk-rs b i{font-style:normal;font-weight:600;font-size:10.5px;color:var(--sub)}.mk-ra{flex:0 0 auto;align-self:center;font-style:normal;color:var(--sub);font-size:13px}" +
    "#mk24 .up,#mk24sh .up{color:#e5484d}#mk24 .dn,#mk24sh .dn{color:#3182f6}" +
    ".mk-hh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}.mk-hh>b{font-size:17px;font-weight:900}.mk-hh>span{font-size:12.5px;color:var(--sub)}" +
    ".mk-vs{display:inline-flex;background:var(--panel2);border-radius:999px;padding:3px}.mk-vs button{font:inherit;font-size:13px;font-weight:800;border:0;background:none;color:var(--sub);padding:6px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-vs button.on{background:var(--panel);color:var(--text);box-shadow:0 1px 3px rgba(0,0,0,.14)}" +
    ".mk-map{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.mk-t{position:relative;font:inherit;color:var(--text);border:0;border-radius:14px;padding:9px 9px 13px;text-align:left;cursor:pointer;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden;min-height:78px;grid-column:span 2}.mk-t.big{grid-column:span 3;min-height:92px;padding:11px 12px 14px}" +
    ".mk-tn{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-t b{font-size:19px;font-weight:900;letter-spacing:-.02em;white-space:nowrap}.mk-t.big .mk-tn{font-size:14.5px}.mk-t.big b{font-size:27px}" +
    ".mk-t small{font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-t.big small{font-size:12px}.mk-t small em{font-style:normal;font-weight:800;color:var(--text)}" +
    ".mk-t u{position:absolute;left:8px;right:8px;bottom:5px;height:4px;border-radius:3px;background:rgba(127,127,127,.22);text-decoration:none}.mk-t u i{display:block;height:100%;border-radius:3px;background:var(--text)}" +
    ".mk-t.edge{outline:2px dashed var(--text);outline-offset:-2px;animation:mk24e 1.8s ease-in-out infinite}" +
    ".mk-lg{grid-column:span 2;font-size:11px;line-height:1.3;color:var(--sub);padding:2px 2px 0 8px;align-self:center;display:flex;flex-direction:column;gap:6px}.mk-lg span{white-space:nowrap}.mk-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:3px;vertical-align:-1px}.mk-lg .a{background:rgba(229,72,77,.6)}.mk-lg .b{background:rgba(49,130,246,.6);margin-left:5px}.mk-lg .c{height:4px;width:14px;background:var(--text);vertical-align:2px}.mk-lg .d{background:none;outline:1.5px dashed var(--text);outline-offset:-1.5px}" +
    "@keyframes mk24e{0%,100%{outline-color:var(--text)}50%{outline-color:rgba(127,127,127,.25)}}@keyframes mk24p{0%,100%{opacity:1}50%{opacity:.3}}@media (prefers-reduced-motion:reduce){.mk-t.edge,.mk-rs small u{animation:none}}" +
    ".mk-ss{display:flex;gap:6px;overflow-x:auto;margin:0 -2px 6px;padding:0 2px 2px;scrollbar-width:none}.mk-ss::-webkit-scrollbar{display:none}.mk-ss button{flex:0 0 auto;font:inherit;font-size:13px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--sub);padding:6px 12px;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-ss button.on{background:var(--text);color:var(--panel);border-color:var(--text)}" +
    ".mk-r{display:grid;grid-template-columns:minmax(0,1.5fr) 62px 62px 62px;align-items:center;gap:6px;width:100%;font:inherit;color:var(--text);background:none;border:0;border-top:1px solid var(--line);padding:9px 2px;text-align:right;cursor:pointer}.mk-rh{font-size:11.5px;color:var(--sub);border-top:0;padding:2px;cursor:default}.mk-rh span:first-child,.mk-n{text-align:left}" +
    ".mk-n{min-width:0}.mk-n b{display:block;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mk-n small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap}.mk-c{font-size:14.5px;font-weight:900;white-space:nowrap}.mk-c i{display:block;font-style:normal;font-size:10.5px;font-weight:500;color:var(--sub)}" +
    ".mk-s b{display:block;font-size:14px;font-weight:900}.mk-s u{display:block;height:4px;border-radius:3px;background:rgba(127,127,127,.2);margin-top:3px;text-decoration:none}.mk-s u i{display:block;height:100%;border-radius:3px;background:var(--acc,#3182f6)}.mk-d{font-size:13.5px;font-weight:800;white-space:nowrap}.mk-r.edge .mk-d{color:#c2620a}" +
    ".mk-wk{margin:10px 0 0;padding:8px 11px;border-radius:12px;background:var(--panel2);font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}.mk-wk.on{color:var(--text)}.mk-wk b{display:block;color:#178a4c;font-size:13.5px}.mk-wk small{display:block;font-size:11px;color:var(--sub);margin-top:2px}" +
    ".mk-ft{display:flex;align-items:center;gap:10px;margin-top:10px}.mk-ft .mk-nt{flex:1;margin:0}.mk-ft button{flex:0 0 auto;font:inherit;font-size:13.5px;font-weight:800;border:0;border-radius:12px;background:var(--acc,#3182f6);color:#fff;padding:10px 13px;cursor:pointer;white-space:nowrap}" +
    ".mk-nt{display:block;font-size:11.5px;line-height:1.5;color:var(--sub);margin-top:8px;word-break:keep-all}" +
    ".mk-df{display:flex;align-items:baseline;gap:8px;border-top:1px solid var(--line);padding:8px 0;font-size:14px;line-height:1.45}.mk-df:first-of-type{border-top:0;padding-top:0}.mk-df em{font-style:normal;font-size:12px;font-weight:900;flex:0 0 auto;min-width:30px}.mk-df b{font-weight:800}.mk-df>span{flex:1;min-width:0;word-break:keep-all}.mk-df small{color:var(--sub);font-size:11.5px;flex:0 0 auto}" +
    ".mk-wt{display:flex;gap:5px;overflow-x:auto;margin:0;padding:0 0 2px;scrollbar-width:none}.mk-wt::-webkit-scrollbar{display:none}.mk-wt button{flex:1 1 0;min-width:0;font:inherit;font-size:12.5px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--sub);padding:8px 0;border-radius:999px;cursor:pointer;white-space:nowrap}.mk-wt button.on{background:var(--text);color:var(--panel);border-color:var(--text)}" +
    ".mk-wx{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:12px 0 2px}.mk-wx b{font-size:16px;font-weight:900}.mk-wx small{font-size:11.5px;color:var(--sub)}" +
    ".mk-w{display:flex;gap:10px;border-top:1px solid var(--line);padding:9px 0}.mk-w>small{flex:0 0 62px;font-size:12.5px;color:var(--sub);line-height:1.5}.mk-w p{flex:1;min-width:0;margin:0;display:flex;flex-direction:column;gap:5px}.mk-w p span{font-size:14.5px;font-weight:800;line-height:1.4;word-break:keep-all}.mk-w p em{display:block;font-style:normal;font-weight:500;font-size:12.5px;color:var(--sub)}.mk-w p em b{font-weight:800}.mk-w i,.mk-st i{font-style:normal;font-size:11px;color:var(--sub);font-weight:600;margin-left:2px}" +
    "html[data-ez=easy][data-hp=mkt] #mk24 .mk-why.kr{border-bottom-left-radius:0;border-bottom-right-radius:0;border-bottom:0;padding-bottom:4px}" +
    "html.mk24-lock{overflow:hidden}#mk24sh{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0);display:flex;align-items:flex-end;justify-content:center;transition:background .2s}#mk24sh.on{background:rgba(0,0,0,.45)}" +
    ".mk-shb{width:100%;max-width:520px;max-height:88vh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--panel);color:var(--text);border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));transform:translateY(100%);transition:transform .24s cubic-bezier(.2,.8,.2,1);box-sizing:border-box}#mk24sh.on .mk-shb{transform:none}" +
    ".mk-sh-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}.mk-sh-h>div{flex:1;min-width:0}.mk-sh-h b{display:block;font-size:21px;font-weight:900}.mk-sh-h small{font-size:12.5px;color:var(--sub)}.mk-sh-h>span{font-size:22px;font-weight:900;white-space:nowrap}.mk-sh-h button{flex:0 0 auto;width:40px;height:40px;border-radius:50%;border:0;background:var(--panel2);color:var(--text);font-size:16px;cursor:pointer}" +
    ".mk-sq{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px}.mk-sq span{background:var(--panel2);border-radius:12px;padding:8px 6px;text-align:center;min-width:0}.mk-sq small{display:block;font-size:11px;color:var(--sub);white-space:nowrap}.mk-sq b{display:block;font-size:15.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".mk-cv{border:1px solid var(--line);border-radius:14px;padding:8px 8px 6px;margin-bottom:10px}.mk-cv svg{display:block;width:100%;height:auto;color:var(--text)}.mk-cl{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:11.5px;color:var(--sub);margin-top:4px}.mk-cl i{display:inline-block;width:12px;height:3px;border-radius:2px;margin-right:3px;vertical-align:3px}.mk-cl i.dash{background:none;border-top:2px dashed var(--text);height:0}.mk-cl small{margin-left:auto;font-size:11px}" +
    ".mk-sl{margin:0;border-top:1px solid var(--line);padding:10px 0;font-size:14.5px;line-height:1.5;word-break:keep-all}.mk-sl em{display:block;font-style:normal;font-size:12px;font-weight:800;color:var(--sub);margin-bottom:1px}.mk-sl small{display:block;font-size:12.5px;color:var(--sub);margin-top:2px}.mk-sl.hot em{color:#c2620a}.mk-sl.good em{color:#178a4c}" +
    ".mk-st{border-top:1px solid var(--line);padding-top:10px}.mk-st .mk-hh{margin-bottom:6px}.mk-st .mk-hh>b{font-size:14.5px}.mk-st p{margin:0 0 6px;display:flex;flex-wrap:wrap;gap:6px}.mk-st p span{background:var(--panel2);border-radius:10px;padding:5px 9px;font-size:13px;font-weight:700;white-space:nowrap}" +
    ".m7-vd{display:flex;align-items:center;gap:13px;border-radius:16px;padding:13px 14px;margin-bottom:10px}.m7-vd p{margin:0;min-width:0}.m7-vd b{display:block;font-size:18px;font-weight:900;line-height:1.3;word-break:keep-all}.m7-vd small{display:block;font-size:13px;color:var(--sub);font-weight:700;line-height:1.4;margin-top:2px;word-break:keep-all}" +
    ".m7-vd.ok{background:rgba(47,158,68,.14)}.m7-vd.ok b{color:color-mix(in srgb,#2f9e44 78%,var(--text))}.m7-vd.half{background:rgba(245,159,0,.15)}.m7-vd.half b{color:color-mix(in srgb,#e8890c 62%,var(--text))}.m7-vd.rest{background:rgba(57,135,229,.13)}.m7-vd.rest b{color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}" +
    ".m7-bt{flex:none;display:flex;flex-direction:column-reverse;gap:3px;width:30px;padding:4px;border-radius:8px;box-shadow:inset 0 0 0 2.5px color-mix(in srgb,var(--sub) 70%,transparent);position:relative}.m7-bt::before{content:\"\";position:absolute;top:-5px;left:9px;width:12px;height:4px;border-radius:2px 2px 0 0;background:color-mix(in srgb,var(--sub) 70%,transparent)}.m7-bt i{display:block;height:8px;border-radius:2px;background:color-mix(in srgb,var(--sub) 18%,transparent)}.m7-vd.ok .m7-bt i.on{background:#2f9e44}.m7-vd.half .m7-bt i.on{background:#f0a020}" +
    ".m7-rd,.m7-bx{background:var(--panel2);border-radius:16px;padding:12px 14px;margin-bottom:10px}.m7-rd p,.m7-bx p{margin:0}.m7-rd .t,.m7-bx .t{font-size:13px;font-weight:900;color:var(--sub);word-break:keep-all}.m7-bx .t small{font-weight:700;margin-left:4px;font-size:13px}.m7-rd .t em{font-style:normal;color:#fff;background:#e8590c;border-radius:6px;padding:1px 7px;margin-left:4px;font-size:13px}" +
    ".m7-rd .big{font-size:16px;font-weight:800;margin-top:3px;word-break:keep-all;line-height:1.4}.m7-rd .big b{font-size:24px;font-weight:900;color:var(--up,#e03131);letter-spacing:-.02em}.m7-rd.dn .big b{color:var(--down,#1971c2)}.m7-rd.hot{box-shadow:inset 0 0 0 2px #e8590c}" +
    ".m7-rd .rail{position:relative;height:12px;border-radius:999px;background:color-mix(in srgb,var(--sub) 20%,transparent);margin:26px 14px 6px 6px}.m7-rd .rail u{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,color-mix(in srgb,var(--up,#e03131) 35%,transparent),var(--up,#e03131));text-decoration:none}.m7-rd.dn .rail u{background:linear-gradient(90deg,color-mix(in srgb,var(--down,#1971c2) 35%,transparent),var(--down,#1971c2))}" +
    ".m7-rd .rail i{position:absolute;font-style:normal;font-size:20px;line-height:1;top:-23px}.m7-rd .rail i.me{transform:translateX(-50%) scaleX(-1)}.m7-rd .rail i.fl{right:-14px;top:-20px;font-size:22px}" +
    ".m7-rd .ends{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;color:var(--sub)}.m7-rd .ends b{color:var(--text);font-weight:900}.m7-rd .s,.m7-bx .s{font-size:13px;color:var(--sub);line-height:1.5;margin-top:6px;word-break:keep-all}" +
    ".m7-st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:8px!important}.m7-st span{border-radius:11px;padding:7px 2px;text-align:center;font-size:13px;font-weight:800;color:var(--sub);background:var(--panel);line-height:1.3;word-break:keep-all;opacity:.55}.m7-st span i{display:block;font-style:normal;font-size:17px;margin-bottom:2px}.m7-st span.on{opacity:1;color:var(--text);box-shadow:inset 0 0 0 2px var(--text);font-weight:900}.m7-st span.past{opacity:.8}" +
    ".m7-dt{display:flex;gap:6px;margin-top:9px!important}.m7-dt i{flex:1 1 0;max-width:24px;aspect-ratio:1;border-radius:50%;background:var(--up,#e03131)}.m7-dt i.x{background:none;box-shadow:inset 0 0 0 2.5px color-mix(in srgb,var(--sub) 50%,transparent)}.m7-dc{font-size:14px;color:var(--sub);font-weight:700;margin-top:7px!important;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.m7-dc b{font-size:18px;font-weight:900;color:var(--text)}.m7-dc em{font-style:normal;font-size:13px;font-weight:800;border-radius:999px;padding:3px 10px;background:var(--panel)}.m7-dc em.g{background:rgba(47,158,68,.15);color:color-mix(in srgb,#2f9e44 78%,var(--text))}.m7-dc em.b{background:rgba(57,135,229,.14);color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}" +
    ".m7-wn,.m7-du{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:6px;margin-top:9px!important}.m7-wn span,.m7-du span{background:var(--panel);border-radius:12px;padding:8px 5px;text-align:center;min-width:0}.m7-wn small,.m7-du small{display:block;font-size:13px;font-weight:700;color:var(--sub);line-height:1.3;word-break:keep-all}.m7-wn b,.m7-du b{display:block;font-size:17px;font-weight:900;white-space:nowrap;letter-spacing:-.02em;margin:2px 0}.m7-wn .up b,.m7-du b.up{color:var(--up,#e03131)}.m7-wn .dn b,.m7-du b.dn{color:var(--down,#1971c2)}.m7-du span.win{box-shadow:inset 0 0 0 2px #f0a020}" +
    ".m7-nw{margin:0 0 10px;font-size:13.5px;line-height:1.5;color:var(--sub);font-weight:700;border-left:3px solid var(--line);padding:2px 0 2px 10px;word-break:keep-all}.m7-nw b{display:block;color:var(--text);font-weight:900;font-size:14.5px}.m7-nw.good{border-left-color:#2f9e44}.mk-shb .mk-cv{margin-bottom:10px}.mk-shb .mk-st{display:block;gap:0;font-size:inherit;color:inherit;margin-bottom:0}" +
    ".mk-sb{display:flex;gap:8px;margin-top:12px}.mk-sb button{flex:1;font:inherit;font-size:14px;font-weight:800;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:13px;padding:12px 8px;cursor:pointer;min-height:46px}.mk-sb button.pri{background:var(--text);color:var(--panel);border-color:var(--text);flex:0 0 34%}" +
    ".mk-in{display:block;font-size:12.5px;color:var(--sub);margin-bottom:10px}.mk-in input{display:block;width:100%;box-sizing:border-box;margin-top:4px;font:inherit;font-size:16px;color:var(--text);background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.mk-pv img{display:block;width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}" +
    /* 시장 칸에서 겹치는 예전 칸 숨김: 시각 줄·코스피/코스닥 두 칸·나머지 11곳 (지도가 대신) · 🇰🇷 가 아닐 땐 한국 「왜 올랐나」도 */
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-top,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ts,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ixt,html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-ix{display:none!important}" +
    "html[data-ez=easy][data-hp=mkt][data-mkwhy]:not([data-mkwhy=KR]) #main #sayhero>.say-why{display:none!important}" +
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.say-why{border-top-left-radius:0;border-top-right-radius:0;border-top:0;margin-top:-12px}" +
    /* 순서: (한국 왜 올랐나) → 📒 규칙 통장 → 예전 13곳 한 판·경주(접힘)는 맨 끝 */
    "html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezk{order:4!important}html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-old{order:9!important}html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-fold,html[data-ez=easy][data-hp=mkt] #main #sayhero>.ezg-oldb{order:10!important}" +
    "html:not([data-hp=mkt]) #mk24,html:not([data-ez=easy]) #mk24{display:none!important}";
  document.head.appendChild(st);

  /* ⚡ 12/31 「화면이 0.12초 조용해지면 그림」이라 오늘 화면을 다시 그리는 동안(1초쯤 계속 바뀜) 내내 밀려 맨 위 카드가 1.2초 뒤에야 나왔음 → 밀려도 0.16초 안에는 한 번 그림 */
  var T = 0, T1 = 0; function run(){ clearTimeout(T); clearTimeout(T1); T = T1 = 0; paint(); }
  function soon(){ clearTimeout(T); T = setTimeout(run, 120); if (!T1) T1 = setTimeout(run, 160); }
  try { new MutationObserver(soon).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  try { new MutationObserver(soon).observe(document.documentElement, {attributes: true, attributeFilter: ["data-hp", "data-ez"]}); } catch(x) {}
  setInterval(paint, 30000); setInterval(load, 600000);
  load(); setTimeout(paint, 400);
  window.__mk24 = {paint: paint, sheet: function(k){ var h = sheetHtml(k); if (h) openSheet(h); }, img: imgSheet};
})();
