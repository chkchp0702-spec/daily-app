/* 📦 app.b09.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 9/10 (pick.js … mkt1224.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(9,93,["pick.js", "weekdir.js", "ux1207.js", "pb1207.js", "ux1210.js", "ux1211.js", "ux1216.js", "ux1216b.js", "ux1218.js", "ux1221.js", "ux1221b.js", "ux1223.js", "split.js", "mkt1224.js"],[4, 186, 243, 456, 1531, 1720, 1869, 2050, 2207, 2382, 2495, 2580, 2658, 2773]);
/* ======== pick.js ======== */
/* CH Investing — 👀 오늘 눈여겨볼 종목 (12/2 사용자 「오늘 칸에 주목할만한 종목칸 · 컵 완성 후 돌파 · 낙폭 과대인데 실적 되고 밑에서 거래량 터진 종목」→「세 개 다 진행」)
   ① ☕ 컵 돌파: 컵 스캐너 + 눈 검사를 통과하고 최근 돌파한 종목(archive/cup 최신 cards.json — ath + top 중 돌파 10일 안 · 기준가 −3~+8%)
   ② 13곳 판정이 문(門): 그 종목 시장의 주식 몫이 0%면 회색 「시장은 아직 기다리는 중」 — 오늘 판정과 다른 말을 하지 않게(「주식 0%라더니 사라고?」 막기)
      과거 성적: 컵 돌파는 시장이 오를 때 잘 맞고 하락장에선 돌파 실패가 많음 → 실제 앱 컵 신호 성적(perf_cup.json)을 시장별로 정직하게 한 줄
   ③ 🪃 바닥 반등: 실험 칸 검증(k1202_pickbt.json) 통과한 시장만 후보(pick_today.json · 실적 통과만)를 보임. 통과 전엔 「검증 중」 한 줄(11/30 「검증 안 된 건 앱에 안 싣기」)
   ④ 첫 화면을 길게 만들지 않게 처음엔 접힌 한 줄(12/1 「첫 화면 줄이기」) · 고객에게 한 장엔 넣지 않음(개별 종목 = 심의 부담) · 「사라는 뜻 아님」
   새 판정 없음 — 주식 몫은 say.js 모델(__sayModel) 그대로, 종목 숫자는 스캐너·실험 칸 그대로 */
(function(){
  var RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var D = null, T0 = 0, BUSY = false, OPEN = false;
  try { OPEN = localStorage.getItem("pk_open") === "1"; } catch(x) {}
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u, ttl){ if (!window.getJSON) return Promise.resolve(null); return getJSON(u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000)), {ttl: ttl || 300000}).catch(function(){ return null; }); }
  function cur(){ return (typeof window.cur !== "undefined" && window.cur) || ""; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function sgp(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(1); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%p"; }
  function nm(s){ return String(s || "").replace(/\s+-\s+.*$/, "").replace(/\s+(Common|Class [A-Z]|Ordinary|American Depositary).*$/i, "").replace(/\s+Public Limited( Co)?$/i, "").replace(/,?\s+(Inc|Corp|Corporation|Co|Ltd|LTD|Limited|Holdings|PLC|plc|N\.V|S\.A)\.?$/g, "").replace(/\s+(CO|INC|CORP)\.?\s*$/, "").trim() || s; }
  function sg(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(1); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }

  /* 종목 → 앱 13곳 열쇠 · 국기 · 시장 이름 (k1202_pickday.app_key 와 같은 규칙) */
  function keyOf(c){
    c = String(c || "");
    if (/\.KS$/.test(c)) return "kospi"; if (/\.KQ$/.test(c)) return "kosdaq"; if (/\.T$/.test(c)) return "nikkei"; if (/\.HK$/.test(c)) return "hsi";
    if (/\.SS$/.test(c)) return /^688/.test(c) ? "star50" : "shanghai"; if (/\.SZ$/.test(c)) return /^30[01]/.test(c) ? "chinext" : "shenzhen";
    return "sp500";
  }
  var FLAG = {kospi: "🇰🇷", kosdaq: "🇰🇷", sp500: "🇺🇸", nikkei: "🇯🇵", hsi: "🇭🇰", shanghai: "🇨🇳", shenzhen: "🇨🇳", star50: "🇨🇳", chinext: "🇨🇳"};
  var MKN = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국", nikkei: "일본", hsi: "홍콩", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판"};
  var PERF = {kospi: "KR", kosdaq: "KR", sp500: "US", nikkei: "JP", hsi: "HK", shanghai: "CN", shenzhen: "CN", star50: "CN", chinext: "CN"};
  var BTM = {kospi: "KS", kosdaq: "KQ", sp500: "US", nikkei: "JP", hsi: "HK", shanghai: "SS", star50: "SS", shenzhen: "SZ", chinext: "SZ"};

  function load(){
    if (D && Date.now() - T0 < 300000) return Promise.resolve(D);
    if (BUSY) return Promise.resolve(D); BUSY = true;
    var cid = null; try { cid = window.M && M.cats && M.cats.cup && M.cats.cup[0] && M.cats.cup[0].id; } catch(x) {}
    return Promise.all([cid ? gj("archive/cup/" + cid + "/cards.json", 600000) : null, gj("archive/x/perf_cup.json", 600000), gj("archive/x/cup_live.json", 120000),
      gj(RM + "lab/k1202_pickbt.json", 1800000).then(function(j){ return j || gj("archive/x/pick/k1202_pickbt.json", 1800000); }), gj(RM + "lab/pick_today.json", 1800000).then(function(j){ return j || gj("archive/x/pick/pick_today.json", 1800000); }), window.__sayModel ? window.__sayModel().catch(function(){ return null; }) : null])
      .then(function(r){ BUSY = false; D = {cid: cid, cards: r[0], perf: r[1], live: r[2], bt: r[3], today: r[4], M: r[5]}; T0 = (cid && r[0]) ? Date.now() : Date.now() - 280000; return D; }   /* 🩹 12/16 목록(M)이 늦어 컵 묶음 번호를 못 얻은 채 5분 굳던 것 → 20초 뒤 다시 */, function(){ BUSY = false; return D; });
  }

  function shares(){
    var o = {}; try { (D.M && D.M.easy && D.M.easy.grid || []).forEach(function(g){ if (g.share != null) o[g.key] = g.share; }); } catch(x) {}
    return o;
  }
  window.__pickLoad = function(){ return load(); };
  window.__pickBottom = function(){ try { return D ? bottom() : null; } catch(x) { return null; } };   // 🧊 12/16 깔때기 ③ 🪃 — 같은 후보·같은 검증 문   // 🔻 12/16 주문서 깔때기가 종목 자료를 스스로 부름
  window.__pickCups = function(){ try { return D && D.cards ? {list: cups(), day: (D.cid || "").slice(0, 10), perf: D.perf || null} : null; } catch(x) { return null; } };   // 🔻 12/7 주문서 깔때기가 같은 후보·같은 문(門)을 씀
  function pts(p){   // 스캐너 투자포인트 중 실적·강도만 (짧게)
    return String(p || "").split("·").map(function(s){ return s.trim(); }).filter(function(s){ return /분기이익|ROE|주가강도|매출/.test(s); }).slice(0, 3).join(" · ");
  }
  function cups(){
    var C = D.cards; if (!C) return [];
    var day = (D.cid || "").slice(0, 10), t0 = day ? new Date(day + "T00:00:00Z").getTime() : Date.now(), seen = {}, out = [];
    function fresh(x){ if (!x.brk || !x.brkday) return false; var d = (t0 - new Date(x.brkday + "T00:00:00Z").getTime()) / 864e5; return d >= 0 && d <= 10; }
    (C.ath || []).concat((C.top || []).filter(function(x){ return fresh(x) && x.dist >= -3 && x.dist <= 8; })).forEach(function(x){
      if (!x || !x.code || seen[x.code]) return; seen[x.code] = 1;
      var lv = D.live && D.live.items && D.live.items[x.code], dist = lv && lv.d != null ? lv.d : x.dist;
      if (dist != null && dist < -10) return;   // 기준가 −10% 아래로 밀렸으면 이미 실패 쪽 — 안 보임
      // 🩹 12/11 사용자 「이게 지금 맞는겨?」→「어캐든 고쳐」: 기준가 아래 종가가 나면 컵 차트 규칙상 돌파 실패 — 후보에서 빼고 ❌ 로 따로
      //   cup_live.json 의 fail(기준가 아래 첫 종가 날) · 없으면 스캔 종가(x.dist = 스캔 날 종가 기준)가 기준가 아래인지로
      var fail = lv && lv.k === "brk" ? (lv.fail || null) : (x.brk && x.dist != null && x.dist < 0 ? day : null);
      var failTxt = fail ? (lv && lv.k === "brk" ? md(fail) + " 종가가" : md(day) + " 스캔 값이") + " 기준가 아래" : "";
      var basis = lv && lv.d != null ? (lv.s === "장중" || lv.s === "시간외" ? lv.s + " " + String(lv.at || "").slice(11, 16) : (lv.cd ? md(lv.cd) + " 종가" : lv.s || "")) : (day ? md(day) + " 스캔" : "");
      out.push({code: x.code, name: x.name, key: keyOf(x.code), ath: x.tag === "사상최고가 돌파", brkday: x.brkday, dist: dist, liveAt: basis, fail: fail, failTxt: failTxt, score: x.score || 0, pt: pts(x.point), pivot: x.pivot, sector: x.sector || ""});
    });
    var S = shares();
    out.forEach(function(x){ x.share = S[x.key] != null ? S[x.key] : null; x.open = !x.fail && (x.share == null || x.share > 0); });
    out.sort(function(a, b){ return (!a.fail - !b.fail) * -1 || (b.open - a.open) || (b.ath - a.ath) || (b.score - a.score); });
    return out;
  }
  function perfLine(keys){   // 실제 앱 컵 신호 20거래일 뒤 성적 — 시장별
    var P = D.perf, by = P && P.stats && P.stats.by_mkt; if (!by) return "";
    var seen = {}, parts = [];
    keys.forEach(function(k){ var m = PERF[k]; if (!m || seen[m] || !by[m] || !by[m].r20 || !by[m].r20.n) return; seen[m] = 1;
      var r = by[m].r20; parts.push({KR: "한국", US: "미국", JP: "일본", HK: "홍콩", CN: "중국"}[m] + " 10번 중 " + Math.round(r.win / 10) + "번 이익 · 평균 " + sg(r.avg)); });
    var a = P.stats.all && P.stats.all.r20;
    if (!parts.length && a && a.n) parts.push("10번 중 " + Math.round(a.win / 10) + "번 이익 · 평균 " + sg(a.avg));
    return parts.length ? "📊 실제 컵 신호 20거래일 뒤 (" + md(P.first) + "부터): " + parts.join(" / ") : "";
  }
  function gateLine(){   // 실험 칸 검증 — 시장이 오를 때 vs 하락장
    var g = D.bt && D.bt.verdict && D.bt.verdict.cup_gate, lc = D.bt && D.bt.live_cup;
    if (!g || g.up_xavg60 == null || g.down_xavg60 == null) return "";
    var s = "🔬 과거 검증(컵 돌파 근사 · 60거래일 · 지수보다): 시장 200일선 위일 때 " + sgp(g.up_xavg60) + " · 아래일 때 " + sgp(g.down_xavg60);
    if (lc && lc.up && lc.down && lc.up.r20 && lc.down.r20) s += " · 실제 신호 20일: 오를 때 평균 " + sg(lc.up.r20.avg) + " / 하락장 " + sg(lc.down.r20.avg);
    return s + (g.ok ? " → 시장이 열린 곳 먼저 보이는 게 맞아요" : " → 차이가 뚜렷하지 않아요");
  }
  function bottom(){
    var bt = D.bt, T = D.today, S = shares();
    if (!bt || !bt.verdict) return {state: "wait", t: "검증 돌리는 중이에요 · 결과가 나오면 여기 적혀요"};
    var V = bt.verdict.bottom || {}, pass = bt.verdict.bottom_pass || [], q = (V.confirm && V.confirm.ALL) || (V.quick && V.quick.ALL) || null;
    if (!pass.length){
      var t = "검증 결과 아직 통과 못 했어요" + (q && q.xavg60 != null ? " — 하락장에서 60거래일 뒤 지수보다 " + sgp(q.xavg60) + " (통과 기준 +3%p · 앞뒤 구간 모두" + (q.why && q.why.length ? " · 걸린 것: " + q.why.slice(0, 2).join(", ") : "") + ")" : "") + " · 그림자 채점만 계속해요";
      return {state: "fail", t: t};
    }
    var all = ((T && T.cands) || []).filter(function(x){ return x.earn_ok && pass.indexOf(BTM[x.key] || x.mkt) >= 0 || x.earn_ok && pass.indexOf("ALL") >= 0; });
    // 12/4 사용자 「한국은 없나?」 — 통과한 시장마다 최소 1개씩 먼저 고르고 나머지를 원래 순서로 채움(합 3개 · 시장이 더 많으면 시장 수만큼)
    var seenM = {}, firsts = [];
    all.forEach(function(x, i){ var m = BTM[x.key] || x.mkt; if (!seenM[m]){ seenM[m] = 1; firsts.push(i); } });
    var lim = Math.max(3, firsts.length), keep = firsts.slice();
    for (var ci = 0; ci < all.length && keep.length < lim; ci++) if (keep.indexOf(ci) < 0) keep.push(ci);
    keep.sort(function(a, b){ return a - b; });
    var c = keep.map(function(i){ return all[i]; });
    c.forEach(function(x){ x.share = S[x.key] != null ? S[x.key] : null; });
    var NMB = {KS: "코스피", KQ: "코스닥", US: "미국", JP: "일본", HK: "홍콩", SS: "상해", SZ: "심천", ALL: "전체"};
    return {state: "pass", t: c.length ? "" : "오늘은 조건 맞는 종목이 없어요", c: c, at: T && T.day,
      ok: "🔬 과거 검증 통과: " + pass.map(function(k){ var v = (V.quick && V.quick[k] && V.quick[k].pass ? V.quick[k] : V.confirm && V.confirm[k]) || {}; return (NMB[k] || k) + (v.xavg60 != null ? " (60거래일 지수보다 " + sgp(v.xavg60) + " · " + v.n + "번)" : ""); }).join(" · ") + " — 나머지 시장은 그림자 채점만"};
  }

  function rowCup(x){
    var sub = (x.ath ? "★ 사상최고가 돌파" : "돌파") + " " + md(x.brkday) + (x.dist != null ? " · 기준가 " + sg(x.dist) + (x.liveAt ? " <small>(" + e(x.liveAt) + ")</small>" : "") : "");
    if (x.fail) return '<button type="button" class="pk-r off" data-op="' + e(x.code) + '">' +
      '<span class="pk-n"><b>' + e(nm(x.name)) + '</b><em>' + (FLAG[x.key] || "") + " " + e(MKN[x.key] || "") + '</em></span>' +
      '<span class="pk-s">' + sub + '</span><span class="pk-w">❌ 돌파 실패 — ' + e(x.failTxt) + '(' + e(x.pivot) + ') · 컵 차트 규칙상 정리</span></button>';
    var warn = !x.fail && x.dist != null && x.dist >= 0 && x.dist < 2 ? '<span class="pk-w">⚠️ 기준가까지 ' + x.dist.toFixed(1) + '% — 오늘 종가가 ' + e(x.pivot) + ' 아래면 정리</span>' : '';
    return '<button type="button" class="pk-r' + (x.open ? "" : " off") + '" data-op="' + e(x.code) + '">' +
      '<span class="pk-n"><b>' + e(nm(x.name)) + '</b><em>' + (FLAG[x.key] || "") + " " + e(MKN[x.key] || "") + '</em></span>' +
      '<span class="pk-s">' + sub + '</span>' + (x.pt ? '<span class="pk-p">' + e(x.pt) + '</span>' : '') + warn +
      (x.open ? '' : '<span class="pk-w">⏸ 이 시장은 아직 기다리는 중 (주식 ' + x.share + '%) — 시장이 쉴 때 돌파는 실패가 많았어요(아래 성적)</span>') + '</button>';
  }
  function rowBtm(x){
    var sub = "고점 대비 " + sg(x.dd) + " · " + md(x.spike_day) + " 거래량 " + x.spike_x + "배" + (x.confirm ? " · 그날 고가 넘음" : " · 그날 저가 지키는 중");
    var er = x.earn && x.earn.rev_yoy != null ? "영업이익 흑자 · 매출 전년보다 " + sg(x.earn.rev_yoy) : "영업이익 흑자";
    return '<button type="button" class="pk-r' + (x.share === 0 ? " off" : "") + '" data-op="' + e(x.code) + '">' +
      '<span class="pk-n"><b>' + e(nm(x.name)) + '</b><em>' + (FLAG[x.key] || "") + " " + e(MKN[x.key] || "") + '</em></span><span class="pk-s">' + e(sub) + '</span><span class="pk-p">' + e(er) + '</span>' +
      (x.share === 0 ? '<span class="pk-w">⏸ 이 시장은 아직 기다리는 중 (주식 0%)</span>' : '') + '</button>';
  }
  function html(){
    var C = cups(), on = C.filter(function(x){ return x.open; }), off = C.filter(function(x){ return !x.open && !x.fail; }), bad = C.filter(function(x){ return x.fail; }), B = bottom();
    var sum = "☕ 컵 돌파 " + (C.length ? on.length + (off.length ? " · 대기 " + off.length : "") + (bad.length ? " · 실패 " + bad.length : "") : "없음") + " · 🪃 바닥 반등 " + (B.state === "pass" ? (B.c.length + "") : "검증 중");
    var h = '<button type="button" class="say-l pk-h' + (OPEN ? " on" : "") + '" data-pkopen="1" aria-expanded="' + OPEN + '"><b>👀 오늘 눈여겨볼 종목</b><span>' + e(sum) + '</span><i>' + (OPEN ? "▴" : "▾") + '</i></button>';
    if (!OPEN) return h;
    h += '<div class="pk-b"><p class="pk-nt">후보일 뿐 · 사라는 뜻 아님 · 시장 판정(주식 몫)이 먼저예요</p>';
    h += '<div class="pk-k">☕ 컵 완성 후 돌파 <small>' + (D.cid ? md(D.cid) + " 스캔 · 눈 검사 통과" : "") + '</small></div>';
    if (!C.length) h += '<p class="pk-e">최근 10일 안에 돌파한 컵이 없어요' + (D.cards && D.cards.top ? " · 돌파 직전 그릇 " + D.cards.top.length + "개는 신호 탭에서" : "") + '</p>';
    else h += on.slice(0, 5).map(rowCup).join("") + (off.length ? '<details class="pk-d"><summary>⏸ 시장이 기다리는 곳 ' + off.length + '개</summary>' + off.slice(0, 6).map(rowCup).join("") + '</details>' : '') +
      (bad.length ? '<details class="pk-d"><summary>❌ 돌파 실패로 뺀 곳 ' + bad.length + '개</summary>' + bad.slice(0, 6).map(rowCup).join("") + '</details>' : '');
    var pl = perfLine(C.map(function(x){ return x.key; })), gl = gateLine();
    if (pl) h += '<p class="pk-f">' + e(pl) + '</p>'; if (gl) h += '<p class="pk-f">' + e(gl) + '</p>';
    h += '<div class="pk-k">🪃 크게 빠졌는데 실적 버티고 바닥에서 거래량 터진 종목</div>';
    if (B.state === "pass") h += B.c.map(rowBtm).join("") + (B.t ? '<p class="pk-e">' + e(B.t) + '</p>' : '') + '<p class="pk-f">' + e(B.ok) + '</p>';
    else h += '<p class="pk-e">🔬 ' + e(B.t) + '</p>';
    h += '<p class="pk-f">기준: 52주 고점 −35%↓(지수 낙폭의 1.5배↓) · 10일 안 거래량 3배↑·아래꼬리 · 그날 저가 안 깸 · 최근 분기 영업이익 흑자·매출 안 줄어듦</p></div>';
    return h;
  }
  function mount(){
    if (cur() !== "home") return;
    var hero = document.getElementById("sayhero"); if (!hero || !hero.parentNode) return;
    var box = document.getElementById("pickbox");
    if (!box || box.parentNode !== hero.parentNode){ if (box) box.remove(); box = document.createElement("section"); box.id = "pickbox"; box.setAttribute("data-noemo", "1"); hero.insertAdjacentElement("afterend", box); box.__h = ""; }
    if (!D){ load().then(function(){ draw(); }); return; }
    draw();
    if (Date.now() - T0 > 300000) load().then(function(){ draw(); });
  }
  function draw(){
    var box = document.getElementById("pickbox"); if (!box || !D) return;
    var h = ""; try { h = html(); } catch(x) { h = ""; }
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }
  document.addEventListener("click", function(ev){
    var t = ev.target.closest && ev.target.closest("[data-pkopen]"); if (!t) return;
    ev.stopPropagation(); OPEN = !OPEN; try { localStorage.setItem("pk_open", OPEN ? "1" : "0"); } catch(x) {} draw();
  }, true);
  document.addEventListener("click", function(ev){   // 종목 줄 → 종목 화면
    var t = ev.target.closest && ev.target.closest("#pickbox [data-op]"); if (!t) return;
    ev.stopPropagation(); if (typeof window.openOP === "function") window.openOP(t.getAttribute("data-op"));
  }, true);
  window.__pickHtml = function(d, open){ if (d){ D = d; T0 = Date.now(); } if (open != null) OPEN = !!open; return D ? html() : ""; };   // 점검용(건강검진 · 화면 미리보기)
  var MT = 0; try { new MutationObserver(function(){ clearTimeout(MT); MT = setTimeout(function(){ try { mount(); } catch(x) {} }, 150); }).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  setInterval(function(){ try { mount(); } catch(x) {} }, 60000);
  var st = document.createElement("style");
  st.textContent = ".say-on>#pickbox{order:2}#pickbox{margin:0}#pickbox .pk-h{border-top:1px solid var(--line)}#pickbox .pk-h span{flex:1;min-width:0;color:var(--sub);font-size:13px;text-align:right;word-break:keep-all}" +
    ".pk-b{padding:0 0 10px}.pk-nt{margin:0 0 8px;font-size:12px;color:var(--sub)}.pk-k{font-weight:800;font-size:14px;margin:10px 0 6px;word-break:keep-all}.pk-k small{font-weight:400;color:var(--sub);font-size:12px;margin-left:6px}" +
    ".pk-r{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 6px;cursor:pointer}" +
    ".pk-r.off{opacity:.55}.pk-n{display:flex;align-items:baseline;gap:8px;min-width:0}.pk-n b{font-size:15px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pk-n em{font-style:normal;font-size:12px;color:var(--sub);white-space:nowrap;margin-left:auto}" +
    ".pk-s,.pk-p,.pk-w{display:block;font-size:12.5px;line-height:1.45;margin-top:3px;word-break:keep-all}.pk-s{color:var(--text)}.pk-p{color:var(--sub)}.pk-w{color:var(--sub)}" +
    ".pk-e{font-size:13px;color:var(--sub);margin:2px 0 6px;line-height:1.5;word-break:keep-all}.pk-f{font-size:12px;color:var(--sub);margin:4px 0;line-height:1.5;word-break:keep-all}" +
    ".pk-d summary{font-size:13px;color:var(--sub);cursor:pointer;padding:6px 0;list-style:none}.pk-d summary::-webkit-details-marker{display:none}";
  document.head.appendChild(st);
})();
;
__bk(93);
/* ======== weekdir.js ======== */
/* 🌤 12/3 이번 주 방향 — 🏁 선까지 경주의 13곳 줄마다 바로 밑 한 줄 (사용자 16:25 「띄워」 · 16:53 「다른 시장 애들 건 못 줘?」)
   근거(오라클 검증 · 미리 정한 기준: 켜진 날 30↑ · 5일 뒤 오른 비율 켜짐−꺼짐 ≥ +8%p 를 2014 앞·뒤 둘 다):
     · k1203_alike2 B — 코스피·코스닥 「급등 후 급락」 날만: S&P500 5일 +2%↑ (55 vs 47 · 68 vs 49) · 미 반도체 5일 +4%↑ (54 vs 46 · 59 vs 50) ✅
     · k1203_week13 — 15개 지수를 「지금 꼴」(급등 후 급락·하락장·조정·고점 근처)별로 합쳐 6칸 채점 → 통과 0
       (13곳을 합치면 위 두 칸도 약함 = 한국에서만 통과) → 다른 시장은 「검증된 신호 없음」 + 그 꼴의 평소 5일 뒤 오른 비율만
   자료: archive/x/live_ix.json 의 week (live.yml 10분마다 ix_real.py) · 주식 몫 규칙은 안 바꿈 · 앞날 보장 아님
   끄기: index.html 에서 weekdir.js 줄 빼기 */
(function(){
  var W = null, busy = false;
  var RG = {A: "급등 뒤 급락", B: "하락장", C: "조정", D: "고점 근처"};
  var BASE = {A: "48~54%", B: "50~52%", C: "53%", D: "56%"};   // k1203_week13 꼴별 평소 5일 뒤 오른 비율(2014 앞~뒤)
  function load(){
    fetch("archive/x/live_ix.json?t=" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ W = j && j.week; paint(); }).catch(function(){});
  }
  function sg(v){ return __sg(v, 1, "-") + "%"; }
  function line(k){
    if (!W) return "";
    var mk = (W.mk || {})[k], kr = (k === "kospi" || k === "kosdaq") && W[k] && W[k].alike;
    if (kr){
      var on = [];
      if (W.d2) on.push("S&P500 5일 " + sg(W.sp.chg5));
      if (W.d5) on.push("미 반도체 5일 " + sg(W.sox.chg5));
      return on.length
        ? '<span class="wk-l up"><b>🌤 이번 주 위쪽 우세</b><small>' + on.join(" · ") + ' → 비슷한 자리(크게 오른 뒤 급하게 빠진 장)에서 닷새 뒤 오른 날 100번 중 ' + (W.d2 ? "55~68" : "54~59") + '번 · 평소 46~50번</small><em>한국에서만 검증 통과한 신호</em></span>'
        : '<span class="wk-l"><b>⛅ 이번 주 신호 없음</b><small>S&P500 5일 ' + sg(W.sp.chg5) + ' · 미 반도체 5일 ' + sg(W.sox.chg5) + ' — 반반 쪽</small></span>';
    }
    if (!mk || !RG[mk.rg]) return "";
    return "";   // 🧊 12/24 냉정 분석 13차 — 「검증된 신호 없음」 줄이 13줄 중 11줄(화면 2장) → 신호가 켜진 시장에만 붙임 · 꺼진 시장 설명은 📄 시장 한 장(mkt1224.js)에 쉬운 말로
  }
  function paint(){
    if (!W || busy) return; busy = true;
    try {
      var b = document.querySelectorAll(".ezr-r[data-ezrace]");
      for (var i = 0; i < b.length; i++){
        var k = b[i].getAttribute("data-ezrace"), n = b[i].nextElementSibling, h = line(k);
        if (n && n.classList && n.classList.contains("wk-l")) { if (n.getAttribute("data-h") === h) continue; n.parentNode.removeChild(n); }
        if (!h) continue;
        var d = document.createElement("div"); d.innerHTML = h; var el = d.firstChild; el.setAttribute("data-h", h);
        b[i].parentNode.insertBefore(el, b[i].nextSibling);
      }
    } catch(_) {}
    busy = false;
  }
  var css = document.createElement("style");
  css.textContent = '.wk-l{display:block;margin:-2px 0 8px 0;padding:6px 10px;border-radius:10px;background:var(--panel2,rgba(127,127,127,.08));color:var(--text,inherit);font-size:13px;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}' +
    '.wk-l b{display:block;font-size:13.5px;color:var(--text,inherit)}.wk-l.up b{color:#16a34a}.wk-l small{display:block;color:var(--sub,inherit);font-size:12px}' +
    '.wk-l em{display:block;font-style:normal;color:var(--dim,inherit);font-size:11px;margin-top:2px}' +
    '.wk-l.q{font-size:12px;padding:3px 10px;color:var(--sub,inherit)}.wk-l.q::after{content:none}' +
    '.wk-l::after{content:"규칙(주식 몫)은 그대로 · 과거 비율이며 앞날 보장 아님";display:block;color:var(--dim,inherit);font-size:11px}';
  document.head.appendChild(css);
  new MutationObserver(function(){ if (!busy) paint(); }).observe(document.documentElement, {childList: true, subtree: true});
  load(); setInterval(load, 600000);
})();
;
__bk(94);
/* ======== ux1207.js ======== */
/* 👯 12/7 A12/7-1 「같은 기초자산 형제 — 이자가 왜 다를까」 (사용자 12/7 「진행해」)
   🛍 상품 → 🎯 ELS → 🟢 청약 중 맨 위 카드. 기초자산이 똑같은 청약 중 상품끼리 묶고(예: 삼성전자·SK하이닉스 9개),
   두 개를 고르면 「이자 차이」 옆에 과거 재생(2006~ 매 거래일 가입)으로 무엇이 달라졌는지를 조건 하나씩 바꿔 가며 보여 줌:
     A 그대로 → ① 낙인(KI)만 B 로 → ② 상환 조건·주기까지 B 로(= B).
   이자(쿠폰)는 시장이 정한 값이라 쪼개지 않음 — 쪼개는 건 「과거에 달라진 결과」(손실로 끝 · 1년 안에 끝).
   엔진 = els_design.js(🎛 설계기)와 같은 replay (window.__elsDz.replayFor). 리자드·월지급·달러청약은 재생에 안 넣고 표시만.
   📨 두 개 비교를 1080px 그림 한 장으로 → onepage.js 준비 창(카톡·문자 / 사진 저장).
   원칙: 과거 계산 · 미래 보장 아님 · 사라는 말 없음. 끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var SEL = {fam: null, pick: []}, CACHE = {}, BUSY = 0;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  var LAB = {"KOSPI200": "코스피200", "S&P500": "S&P500", "EUROSTOXX50": "유로스탁스50", "NIKKEI225": "니케이225", "HSCEI": "항셍중국(H)", "NASDAQ100": "나스닥100", "어플라이드머티어리얼즈": "어플라이드"};
  function lab(n){ return LAB[n] || n; }
  function md(d){ return d ? String(d).slice(5).replace("-", "/") : ""; }

  /* 조건 읽기 — desc 「75-75(L50)-75-75-70-65, KI 35, 원화, 리자드 조건」 · 「<달러청약 상품> 85-…」 · 「90-…-65(월지급배리어:60), KI 45」 */
  function terms(x){
    var d = String(x.desc || ""), usd = /달러/.test(d), liz = /\(L\d+\)|리자드/.test(d);
    var s = d.replace(/<[^>]*>/g, " ").replace(/\([^)]*\)/g, ""), m = s.match(/(\d{2,3}(?:\s*-\s*\d{2,3})+)/);
    if (!m) return null;
    var br = m[1].split("-").map(function(v){ return +v.trim(); });
    var km = d.match(/KI\s*(\d{2,3})/), ki = km ? +km[1] : null;
    var cm = String(x.cyc || "").match(/(\d+)\s*개월/), cyc = cm ? +cm[1] : (/1년|12개월/.test(x.cyc || "") ? 12 : 6);
    return {br: br, ki: ki, cyc: cyc, usd: usd, liz: liz, mon: !!x.monthly};
  }
  function fams(){
    var API = window.__elsApi; if (!API) return null;
    var D = API.D(), R = API.rep(); if (!D || !R || !R.by_id) return null;
    var F = {};
    (D.els || []).forEach(function(x){
      if ((x.pp || 0) >= 100 || x.cpn == null) return;
      var k = R.by_id[x.isin], t = terms(x); if (!k || !t) return;
      var ua = k.split("|")[0]; (F[ua] = F[ua] || []).push({x: x, t: t, ua: ua.split("+")});
    });
    return Object.keys(F).filter(function(k){ return F[k].length >= 2; }).map(function(k){
      var L = F[k].sort(function(a, b){ return a.x.cpn - b.x.cpn; });
      return {key: k, ua: L[0].ua, L: L, lo: L[0].x.cpn, hi: L[L.length - 1].x.cpn};
    }).sort(function(a, b){ return b.L.length - a.L.length || (b.hi - b.lo) - (a.hi - a.lo); });
  }
  function cond(t){ return t.br.join("-") + (t.ki != null ? " · KI " + t.ki : " · 노낙인") + " · " + (t.cyc === 12 ? "1년" : t.cyc + "개월") + "마다"; }
  function flags(t){ var f = []; if (t.liz) f.push("리자드"); if (t.mon) f.push("월지급"); if (t.usd) f.push("달러청약"); return f; }

  function run(ua, br, cyc, ki){
    var key = ua.join("+") + "|" + br.join("-") + "|" + cyc + "|" + ki;
    if (CACHE[key]) return CACHE[key];
    var Z = window.__elsDz;
    CACHE[key] = Z && Z.replayFor ? Z.replayFor(ua, br, cyc, ki).catch(function(){ return null; }) : Promise.resolve(null);
    return CACHE[key];
  }

  /* ── 그리기 ── */
  function rowHtml(it, i){
    var on = SEL.pick.indexOf(i), t = it.t, fl = flags(t);
    return '<div role="button" tabindex="0" class="sb-r' + (on >= 0 ? " on" : "") + '" data-sbi="' + i + '"><span class="sb-tag">' + (on >= 0 ? (pair()[0] === i ? "A" : "B") : "") + '</span>' +
      '<span class="sb-c"><b>연 ' + (+it.x.cpn).toFixed(2) + '%</b>' + (fl.length ? ' <small class="sb-f">' + fl.join("·") + '</small>' : '') +
      '<small>' + e(cond(t)) + ' · 마감 ' + e(md(it.x.e)) + '</small></span></div>';
  }
  function pair(){ var F = cur(); if (!F) return []; var p = SEL.pick.slice(0, 2).sort(function(a, b){ return F.L[a].x.cpn - F.L[b].x.cpn || a - b; }); return p; }
  function cur(){ var A = fams() || []; for (var i = 0; i < A.length; i++) if (A[i].key === SEL.fam) return A[i]; return A[0] || null; }
  function pct(v){ return v == null ? "–" : (v < 0.5 && v > 0 ? "1% 미만" : v.toFixed(v < 10 && v % 1 ? 1 : 0) + "%"); }
  function dlt(v){ if (v == null) return ""; if (Math.abs(v) < 0.05) return "0"; return (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1); }

  function shell(){
    var A = fams();
    if (!A) return '<div class="loading">형제 상품 묶는 중…</div>';
    if (!A.length) return '<p class="note" style="margin:0">지금 청약 중인 원금 비보장 ELS 중 기초자산이 똑같은 상품이 2개 넘는 묶음이 없어요.</p>';
    if (!SEL.fam || !A.some(function(f){ return f.key === SEL.fam; })){ SEL.fam = A[0].key; SEL.pick = [0, A[0].L.length - 1]; }
    var F = cur();
    return '<div class="sb-fs">' + A.map(function(f){ return '<button type="button" class="sb-fc' + (f.key === F.key ? " on" : "") + '" data-sbf="' + e(f.key) + '">' + e(f.ua.map(lab).join("·")) + ' <b>' + f.L.length + '</b><small>' + f.lo.toFixed(1) + '~' + f.hi.toFixed(1) + '%</small></button>'; }).join("") + '</div>' +
      '<p class="sb-h">두 개를 눌러 고르세요 · 이자 낮은 쪽이 <b>A</b>, 높은 쪽이 <b>B</b></p>' +
      '<div class="sb-l">' + F.L.map(rowHtml).join("") + '</div><div id="sbcmp" class="sb-cmp"></div>';
  }
  function cmp(){
    var box = document.getElementById("sbcmp"); if (!box) return;
    var F = cur(), p = pair();
    if (!F || p.length < 2){ box.innerHTML = '<p class="note" style="margin:0">하나 더 고르면 비교가 나와요.</p>'; return; }
    var A = F.L[p[0]], B = F.L[p[1]], dc = B.x.cpn - A.x.cpn, ta = A.t, tb = B.t;
    var same = ta.br.join("-") === tb.br.join("-") && ta.ki === tb.ki && ta.cyc === tb.cyc;
    var head = '<div class="sb-top"><span>A <b>연 ' + A.x.cpn.toFixed(2) + '%</b></span><span class="sb-ar">→</span><span>B <b>연 ' + B.x.cpn.toFixed(2) + '%</b></span><span class="sb-dc">이자 <b>' + (dc >= 0 ? "+" : "−") + Math.abs(dc).toFixed(2) + '%p</b></span></div>';
    var my = ++BUSY;
    box.innerHTML = head + '<div class="loading">2006년부터 매 거래일 가입한 셈으로 세 번 다시 계산 중…</div>';
    var s0 = run(A.ua, ta.br, ta.cyc, ta.ki), s1 = run(A.ua, ta.br, ta.cyc, tb.ki), s2 = run(A.ua, tb.br, tb.cyc, tb.ki);
    Promise.all([s0, s1, s2]).then(function(R){
      if (my !== BUSY) return;
      if (R.some(function(r){ return !r; })){ box.innerHTML = head + '<p class="note" style="margin:6px 0 0">이 기초자산은 과거 일봉이 모자라 다시 계산할 수 없어요.</p>'; return; }
      var X = {A: A, B: B, dc: dc, R: R, same: same, ua: A.ua};
      box.__x = X;
      box.innerHTML = head + body(X);
      var b = box.querySelector(".sb-send"); if (b) b.onclick = function(ev){ ev.stopPropagation(); send(X, b); };
    });
  }
  function m3(st){ var i = Math.max(0, Math.round(12 / (st.cyc || 6)) - 1); return {f: st.k[Math.min(i, st.k.length - 1)], loss: st.loss || 0, ki: st.ki_touch}; }   // 「1년 안에 끝」 — 3·6·12개월 주기 모두 같은 잣대
  function body(X){
    var a = m3(X.R[0]), k = m3(X.R[1]), b = m3(X.R[2]), ta = X.A.t, tb = X.B.t;
    var rows = [["A 그대로", cond(ta), a], ["① 낙인만 B 로", ta.ki === tb.ki ? "KI 같음 · 바뀐 것 없음" : "KI " + (ta.ki == null ? "없음" : ta.ki) + " → " + (tb.ki == null ? "없음" : tb.ki), k], ["② 상환 조건까지 B 로 (= B)", ta.br.join("-") === tb.br.join("-") && ta.cyc === tb.cyc ? "상환 조건 같음" : tb.br.join("-") + (ta.cyc !== tb.cyc ? " · " + tb.cyc + "개월마다" : ""), b]];
    var tbl = '<table class="sb-t"><tr><th></th><th>1년 안에<br>끝</th><th>손실로<br>끝</th></tr>' + rows.map(function(r){
      return '<tr><td><b>' + e(r[0]) + '</b><small>' + e(r[1]) + '</small></td><td>' + pct(r[2].f) + '</td><td>' + pct(r[2].loss) + '</td></tr>'; }).join("") + '</table>';
    var dl = [b.loss - a.loss, k.loss - a.loss, b.loss - k.loss], df = [b.f - a.f, k.f - a.f, b.f - k.f];
    var bar = function(name, tot, p1, p2, bad){
      var sc = Math.max(Math.abs(p1) + Math.abs(p2), 0.1), w1 = Math.abs(p1) / sc * 100, w2 = Math.abs(p2) / sc * 100;
      return '<div class="sb-b"><div class="sb-bh"><span>' + name + '</span><b class="' + (Math.abs(tot) < 0.05 ? "" : (tot > 0) === bad ? "dn" : "up") + '">' + dlt(tot) + '%p</b></div>' +
        (Math.abs(p1) + Math.abs(p2) < 0.05 ? '<div class="sb-bz">과거엔 차이 없음</div>' :
        '<div class="sb-bb"><i class="k" style="width:' + w1 + '%"></i><i class="c" style="width:' + w2 + '%"></i></div><div class="sb-bl"><span><i class="k"></i>낙인 몫 ' + dlt(p1) + '</span><span><i class="c"></i>상환 조건 몫 ' + dlt(p2) + '</span></div>') + '</div>'; };
    var big = Math.abs(dl[0]) < 0.5 && Math.abs(df[0]) < 0.5;
    var line = X.same ? '두 상품의 조건(상환·KI·주기)이 똑같아요. 이자 차이 ' + Math.abs(X.dc).toFixed(2) + '%p 는 조건이 아닌 곳(발행 날짜·달러청약·월지급 등)에서 나와요.' :
      big ? '과거 20년 재생에선 두 상품 결과가 거의 같았어요(손실로 끝 ' + dlt(dl[0]) + '%p · 1년 안에 끝 ' + dlt(df[0]) + '%p). 이자 ' + Math.abs(X.dc).toFixed(2) + '%p 차이는 과거 재생에 안 잡히는 것(앞으로의 흔들림 예상·더 깊은 폭락 가능성·발행 조건)에서 와요.' :
      '이자 ' + Math.abs(X.dc).toFixed(2) + '%p 를 더 주는 B 는 과거에 손실로 끝난 비율이 ' + dlt(dl[0]) + '%p, 1년 안에 끝난 비율이 ' + dlt(df[0]) + '%p 달랐어요. 더 큰 몫은 「' + (Math.abs(dl[1]) + Math.abs(df[1]) >= Math.abs(dl[2]) + Math.abs(df[2]) ? "낙인" : "상환 조건") + '」.';
    var fl = flags(ta).concat(flags(tb)).filter(function(v, i, s){ return s.indexOf(v) === i; });
    return '<div class="sb-line">' + e(line) + '</div>' + bar("손실로 끝", dl[0], dl[1], dl[2], true) + bar("1년 안에 끝", df[0], df[1], df[2], false) + tbl +
      '<p class="note" style="margin:6px 0 0">' + e(X.R[0].from) + '~' + e(X.R[0].to) + ' 매 거래일 가입 ' + X.R[0].n.toLocaleString() + '번을 조건 하나씩 바꿔 다시 계산(낙인 먼저 → 상환 조건). 이자는 시장이 정한 값이라 쪼개지 않았어요.' + (fl.length ? ' ' + fl.join("·") + ' 조건은 재생에 안 넣었어요.' : '') + ' 과거 계산이고 미래 보장이 아니며, 가입하라는 뜻이 아니에요.</p>' +
      '<button type="button" class="sb-send">📨 이 두 개 비교 한 장</button>';
  }

  /* ── 📨 그림 한 장 (1080px) ── */
  function send(X, btn){
    var W = 1080, P = 64, c = document.createElement("canvas"), g = c.getContext("2d");
    var a = m3(X.R[0]), k = m3(X.R[1]), b = m3(X.R[2]);
    c.width = W; c.height = 1500;
    var F = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    g.fillStyle = "#0f1420"; g.fillRect(0, 0, W, c.height);
    var y = P + 10;
    function tx(s, size, col, x, wt, al){ g.font = (wt || 400) + " " + size + "px " + F; g.fillStyle = col; g.textAlign = al || "left"; g.fillText(s, x == null ? P : x, y); }
    function wrap(s, size, col, lh){ g.font = "400 " + size + "px " + F; var line = "", out = []; String(s).split("").forEach(function(ch){ var t = line + ch; if (g.measureText(t).width > W - P * 2){ out.push(line); line = ch; } else line = t; }); if (line) out.push(line); out.forEach(function(l){ tx(l, size, col); y += lh; }); }
    tx("같은 기초자산 ELS 두 개 — 이자는 왜 다를까", 44, "#ffffff", null, 800); y += 56;
    tx(X.ua.map(lab).join(" · ") + " · 청약 중", 30, "#9aa4b2"); y += 70;
    [["A", X.A], ["B", X.B]].forEach(function(r){
      g.fillStyle = "#1a2232"; g.fillRect(P, y - 44, W - P * 2, 112);
      tx(r[0], 40, r[0] === "A" ? "#8ab4f8" : "#f4a261", P + 24, 800); tx("연 " + r[1].x.cpn.toFixed(2) + "%", 40, "#ffffff", P + 90, 800);
      tx("마감 " + md(r[1].x.e), 28, "#9aa4b2", W - P - 24, 400, "right");
      y += 46; tx(cond(r[1].t) + (flags(r[1].t).length ? " · " + flags(r[1].t).join("·") : ""), 28, "#c9d1d9", P + 90); y += 92;
    });
    y += 6; tx("이자 차이 " + (X.dc >= 0 ? "+" : "−") + Math.abs(X.dc).toFixed(2) + "%p — 과거엔 무엇이 달랐나", 34, "#ffffff", null, 700); y += 58;
    var cols = [P, 640, 880], hd = ["", "1년 안에 끝", "손실로 끝"];
    hd.forEach(function(h, i){ if (i) tx(h, 26, "#9aa4b2", cols[i], 400, "center"); }); y += 50;
    [["A 그대로", a], ["① 낙인만 B 로", k], ["② 상환 조건까지 (= B)", b]].forEach(function(r){
      g.strokeStyle = "#2a3446"; g.beginPath(); g.moveTo(P, y - 38); g.lineTo(W - P, y - 38); g.stroke();
      tx(r[0], 30, "#ffffff", P, 700); tx(pct(r[1].f), 32, "#ffffff", cols[1], 700, "center"); tx(pct(r[1].loss), 32, "#ff6b6b", cols[2], 700, "center"); y += 66;
    });
    y += 20;
    var line = (document.querySelector("#sbcmp .sb-line") || {}).textContent || "";
    g.fillStyle = "#1a2232"; var y0 = y - 40, hh = 0;
    var save = y; wrap(line, 30, "rgba(0,0,0,0)", 44); hh = y - save; y = save;
    g.fillStyle = "#1a2232"; g.fillRect(P, y0, W - P * 2, hh + 36); y += 4; var P0 = P; P = P + 24; wrap(line, 30, "#e6edf3", 44); P = P0; y += 40;
    wrap(X.R[0].from + "~" + X.R[0].to + " 매 거래일 가입 " + X.R[0].n.toLocaleString() + "번을 조건 하나씩 바꿔 다시 계산한 과거 값이에요. 이자는 시장이 정한 값이라 쪼개지 않았어요. 미래를 보장하지 않으며 가입을 권하는 자료가 아니에요. 실제 조건은 투자설명서를 확인하세요.", 24, "#9aa4b2", 36);
    y += 20; tx("CH Investing · " + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), 24, "#6e7681");
    var H = Math.min(c.height, y + 40), out = document.createElement("canvas"); out.width = W; out.height = H; out.getContext("2d").drawImage(c, 0, 0);
    var old = btn.textContent; btn.textContent = "그림 만드는 중…";
    out.toBlob(function(bl){
      btn.textContent = old;
      if (!bl) return;
      var f = new File([bl], "ELS_형제비교_" + new Date().toISOString().slice(0, 10) + ".png", {type: "image/png"});
      if (window.__onepage && window.__onepage.ready) window.__onepage.ready([f], "ELS 두 개 비교");
      else { var u = URL.createObjectURL(bl), a2 = document.createElement("a"); a2.href = u; a2.download = f.name; a2.click(); }
    }, "image/png");
  }

  /* ── 붙이기: 🟢 청약 중 몸통(#pdbody) 맨 위 ── */
  function onOpen(){ var s = document.getElementById("pdseg"); if (!s) return false; var on = s.querySelector("button.on"); return on && on.getAttribute("data-k") === "open"; }
  function paint(){
    var card = document.getElementById("sbcard"); if (!card) return;
    card.querySelector(".sb-in").innerHTML = shell();
    bind(card); cmp();
  }
  function bind(card){
    [].forEach.call(card.querySelectorAll("[data-sbf]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var k = b.getAttribute("data-sbf"); if (k === SEL.fam) return; SEL.fam = k; var F = cur(); SEL.pick = [0, F.L.length - 1]; paint(); }; });
    [].forEach.call(card.querySelectorAll("[data-sbi]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var i = +b.getAttribute("data-sbi"), j = SEL.pick.indexOf(i);
      if (j >= 0){ if (SEL.pick.length > 1) SEL.pick.splice(j, 1); } else { SEL.pick.push(i); if (SEL.pick.length > 2) SEL.pick.shift(); }
      var F = cur(); card.querySelector(".sb-l").innerHTML = F.L.map(rowHtml).join(""); bind(card); cmp(); }; });
  }
  var T = 0;
  function tick(){
    clearTimeout(T); T = setTimeout(function(){
      var pb = document.getElementById("pdbody"); if (!pb || !onOpen()) return;
      if (document.getElementById("sbcard")) return;
      if (!/원금 비보장/.test(pb.textContent || "")) return;
      var API = window.__elsApi; if (API && !API.rep()) { API.load().then(tick); }
      var s = document.createElement("section"); s.className = "card no-clp"; s.id = "sbcard"; s.setAttribute("data-xc", "1"); s.setAttribute("data-cz", "done");
      s.innerHTML = '<h3>👯 같은 기초자산 형제 — 이자가 왜 다를까 <span class="mut">청약 중 · 기초자산이 똑같은 상품끼리</span></h3><div class="sb-in"></div>';
      pb.insertBefore(s, pb.firstChild);
      paint();
      if (!fams()) setTimeout(function(){ if (document.getElementById("sbcard")) paint(); }, 1500);
    }, 120);
  }
  new MutationObserver(tick).observe(document.documentElement, {childList: true, subtree: true});

  var css = document.createElement("style");
  css.textContent =
    "#sbcard h3 .mut{font-weight:400;font-size:12.5px}" +
    ".sb-fs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}.sb-fs::-webkit-scrollbar{display:none}" +
    ".sb-fc{flex:none;border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:999px;padding:6px 11px;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}" +
    ".sb-fc b{margin-left:2px}.sb-fc small{margin-left:5px;color:var(--sub);font-size:12px}.sb-fc.on{background:#f4a261;color:#111;border-color:transparent}.sb-fc.on small{color:#333}" +
    ".sb-h{margin:6px 0 4px;font-size:12.5px;color:var(--sub)}" +
    ".sb-l{display:flex;flex-direction:column;gap:4px;max-height:300px;overflow-y:auto}" +
    ".sb-r{flex:none;height:auto;display:flex;align-items:center;gap:8px;text-align:left;border:1px solid var(--line);background:transparent;color:var(--text);border-radius:10px;padding:7px 9px;font:inherit;cursor:pointer}" +
    ".sb-r.on{border-color:#f4a261;background:rgba(244,162,97,.08)}" +
    ".sb-tag{flex:none;width:22px;height:22px;border-radius:50%;border:1px solid var(--line);font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}" +
    ".sb-r.on .sb-tag{background:#f4a261;color:#111;border-color:transparent}" +
    ".sb-c{display:flex;flex-direction:column;min-width:0}.sb-c b{font-size:14px}.sb-c small{font-size:12.5px;color:var(--sub);overflow-wrap:anywhere}.sb-c .sb-f{display:inline;color:#f4a261;font-size:12px}" +
    ".sb-cmp{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}" +
    ".sb-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:14px}.sb-ar{color:var(--sub)}.sb-dc{margin-left:auto}.sb-dc b{color:#f4a261}" +
    ".sb-line{margin:8px 0;font-size:13.5px;line-height:1.5;background:var(--panel2);border-radius:10px;padding:8px 10px}" +
    ".sb-b{margin:8px 0}.sb-bh{display:flex;justify-content:space-between;font-size:13px}.sb-bz{font-size:12.5px;color:var(--sub);margin-top:2px}" +
    ".sb-bb{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--panel2);margin-top:4px}.sb-bb i{display:block;height:100%}" +
    ".sb-bb i.k,.sb-bl i.k{background:#8ab4f8}.sb-bb i.c,.sb-bl i.c{background:#f4a261}" +
    ".sb-bl{display:flex;gap:12px;font-size:12.5px;color:var(--sub);margin-top:3px}.sb-bl i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}" +
    ".sb-t{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}.sb-t th{min-width:60px;font-weight:400;color:var(--sub);font-size:12px;padding:3px 2px;text-align:center;line-height:1.25}" +
    ".sb-t td{white-space:nowrap;padding:6px 2px;border-top:1px solid var(--line);text-align:center;font-variant-numeric:tabular-nums}.sb-t td:first-child{text-align:left}.sb-t td:first-child{white-space:normal}.sb-t td small{display:block;color:var(--sub);font-size:12px;overflow-wrap:anywhere}" +
    ".sb-send{margin-top:10px;width:100%;border:0;border-radius:12px;padding:11px;background:#2f6feb;color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer}";
  document.head.appendChild(css);
})();
;
__bk(95);
/* ======== pb1207.js ======== */
/* CH Investing — 🧊 12/7 냉정 분석 9차 「오늘·시황을 PB 에게 더 쓸모 있게」 (사용자 「4,6,11번 빼고 다 진행해」)
   🏠 오늘 (첫 화면 한 문장 바로 아래 · 📌 ⑤ 세 칸 자리 고정 — 2027-03-07 까지 이 순서 그대로)
     ② 🤝 두 목소리 — 길게 보는 규칙(say.json 주식 몫) vs 5일 신호(live_ix week · 검증 통과 칸만)가 같은 쪽인지 · 엇갈리면 숨기지 않고 「엇갈림」
     ① 🔦 오늘 딱 하나 다른 것 — 13곳 + 환율·금리·VIX·금·유가 중 「지난 1년 중 가장 드문 움직임」 하나 (pb_today.json hist 에 화면과 같은 실시간 값을 붙여 순위를 다시 셈)
        + 지금과 같은 꼴(고점 대비 낙폭 구간)에서 그런 날 뒤 5거래일 성적 (pb_today.json odd · 10년)
     ③ ☎️ 오늘 고객이 물을 질문 TOP 3 — 오늘 움직임으로 qa.json 25개 중 3개 · 누르면 그 답이 바로 열림
     ⑫ 📨 오늘 같은 날 고객 한 장 — 큰 움직임(코스피 ±2% 등 · pb_today.py EV 와 같은 기준)이 나온 날만 · 이름만 넣고 보냄
   🌐 시황 (리포트 맨 위)
     ⑩ 🪞 어제 한 말 → 결과 한 줄 (리포트 yesterday_grades · 「나」 성적 그대로)
     ⑧ ⏱ 30초 · 3분 · 30분 — 같은 시황을 세 길이로 (세 줄 → 카드 5장(#mo19) → 풀버전)
     ⑦ ⛓ 왜 움직였나 사슬 — 밤사이 미국 업종 → 오늘 한국 같은 업종 → 대표 종목·ETF + 과거 같은 꼴 장에서 따라간 비율 (pb_today.json chain)
     ⑨ 📅 이번 주 지뢰·기회 달력 — FOMC·옵션 만기 날 전후, 지금과 같은 꼴이던 때 성적 (pb_today.json events)
   🩹 선 숫자 맞추기 — 서버 글(아침판·고객 질문 답 등)의 「코스피 50일선 5,742」처럼 하루 묵은 선 숫자를 정본 say.json facts 값으로 화면에서 바로잡음 (±3% 안일 때만 · window.__lineFix 에 몇 개 고쳤는지)
   원칙: 새 판정 없음 · 숫자는 원본 그대로 · 과거 기록이며 앞날 보장 아님 · 사라·팔라는 말 없음 · 자료가 없으면 칸을 안 그림
   끄기: index.html 📦list 에서 이 줄 빼기 */
(function(){
  var D = document, RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var RD = RM.replace(/market\/$/, "data/");
  var EV = {kospi: 2.0, kosdaq: 2.5, sp500: 2.0, nasdaq: 2.5, nikkei: 2.5, hsi: 2.5, star50: 3.0, usdkrw: 1.0};   // pb_today.py EV 와 같음
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nasdaq: "나스닥100", nikkei: "닛케이225", sox: "미 반도체(SOX)", shanghai: "상해종합", shenzhen: "심천성분", star50: "과창판50", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크",
    vix: "VIX 공포지수", usdkrw: "원·달러 환율", us10y: "미 10년물 금리", gold: "금", wti: "유가(WTI)"};
  var RGT = {top: "고점 근처", corr: "조정", bear: "하락장"};
  var PIN_UNTIL = "2027-03-07";
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function strip(s){ return String(s == null ? "" : s).replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim(); }
  function kst(){ return new Date(Date.now() + 9 * 3600e3); }
  function today(){ return kst().toISOString().slice(0, 10); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function wd(s){ try { return "일월화수목금토".charAt(new Date(s + "T00:00:00Z").getUTCDay()); } catch(x) { return ""; } }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function cl(v){ return v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function cur(){ return (typeof window.cur !== "undefined" && window.cur) || ""; }
  function hp(){ return D.documentElement.getAttribute("data-hp") || "today"; }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000));
    return (window.getJSON ? getJSON(q, {ttl: ttl || 300000}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function dGap(a, b){ try { return Math.round((new Date(a + "T00:00:00Z") - new Date(b + "T00:00:00Z")) / 864e5); } catch(x) { return 99; } }
  function usFresh(d){ var g = dGap(today(), d); return g <= 1 || (kst().getUTCDay() === 1 && g <= 3); }   // pb_today.py us_fresh 와 같음

  /* ───────────── 자료 ───────────── */
  var MV = [], SEC = null, FL = null, FLG = null, BC = null, WLV = null, CNG = null, WH = null, SJ = null, SC = null, TRD = null, TRL = null, TRB = null, TRP = null, P70 = null, P7S = null, OPN = (function(){ try { var o = JSON.parse(localStorage.getItem("pb_open") || "{}") || {}; if (o.f && o.l) o.f = false; var td = today(); if (o.d !== td){ ["f", "l", "x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8", "x9", "q"].forEach(function(k){ delete o[k]; }); o.d = td; } return o; } catch(x) { return {}; } })(), PB = null, QA = null, K = null, U = null, X = null, SY = null, RP = null, T0 = 0, BUSY = false;
  function load(force){
    if (BUSY || (!force && Date.now() - T0 < 120000 && PB)) return Promise.resolve();
    BUSY = true;
    return Promise.all([gj("archive/x/pb_today.json", 300000), gj(RM + "qa.json", 300000), gj("archive/x/live_kr.json", 120000), gj("archive/x/live_us.json", 300000), gj("archive/x/live_ix.json", 300000), gj(RM + "say.json", 120000), gj(RM + "sectors.json", 900000), gj("archive/x/flow_kr.json", 600000), gj("archive/x/funnel_log.json", 900000), gj("archive/x/wl_live.json", 120000), gj("archive/x/cn_growth.json", 900000), gj("archive/x/whale_pick.json", 900000), gj("inbox/msr/market/catch.json", 300000), gj("archive/x/strong_jp.json", 900000), gj("archive/x/strong_cn.json", 900000), gj("archive/x/trend.json", 900000), gj("archive/mb/market/lab/k1222_trend.json", 1800000), gj("archive/mb/market/lab/k1223_basket.json", 1800000), gj("archive/mb/market/lab/k1223_pull.json", 1800000), gj("archive/x/p70.json", 1800000), gj("archive/x/p70_state.json", 600000)])
      .then(function(r){
        SEC = (r[6] && r[6].compass) ? r[6] : SEC; FL = (r[7] && r[7].secs) ? r[7] : FL; WLV = (r[9] && r[9].q) ? r[9] : WLV; CNG = (r[10] && r[10].rows) ? r[10] : CNG; WH = (r[11] && r[11].rank) ? r[11] : WH; BC = (r[12] && r[12].at) ? r[12] : BC; SJ = (r[13] && r[13].day) ? r[13] : SJ; SC = (r[14] && r[14].at) ? r[14] : SC; TRD = (r[15] && r[15].mk) ? r[15] : TRD; TRL = (r[16] && (r[16].us || r[16].kr)) ? r[16] : TRL; TRB = (r[17] && (r[17].us || r[17].kr)) ? r[17] : TRB; TRP = (r[18] && (r[18].us || r[18].kr)) ? r[18] : TRP; P70 = (r[19] && r[19].mk) ? r[19] : P70; P7S = (r[20] && r[20].mk) ? r[20] : P7S; FLG = (r[8] && r[8].n) ? {n: r[8].n, first: r[8].first, score: r[8].score, stock: r[8].stock, us: r[8].us, hi: r[8].hi} : FLG;
        PB = r[0] || PB; QA = (r[1] && r[1].items) ? r[1] : QA; K = r[2] || K; U = r[3] || U; X = r[4] || X; SY = (r[5] && r[5].markets) ? r[5] : SY; T0 = Date.now();
        if (!QA) return gj("archive/mb/market/qa.json", 600000).then(function(q){ if (q && q.items) QA = q; });
      }).then(function(){ BUSY = false; }, function(){ BUSY = false; });
  }
  function sayNow(){ try { return (window.__sayNow && __sayNow()) || SY; } catch(x) { return SY; } }
  /* 리포트(시황) 자료 — 오늘 것이 없으면 며칠 앞으로 (서버 → 앱 안 사본) */
  function loadReport(){
    if (RP && Date.now() - RP._t < 300000) return Promise.resolve(RP);
    var t = kst(), ds = [];
    for (var i = 0; i < 5; i++){ ds.push(new Date(t.getTime() - i * 864e5).toISOString().slice(0, 10)); }
    var tryOne = function(i){
      if (i >= ds.length) return Promise.resolve(null);
      return gj(RD + ds[i] + ".json", 300000).then(function(j){ if (j && (j.summary || j.one_liner)) return j;
        return gj("archive/mb/data/" + ds[i] + ".json", 600000).then(function(j2){ return (j2 && (j2.summary || j2.one_liner)) ? j2 : tryOne(i + 1); }); });
    };
    return tryOne(0).then(function(j){ if (j){ j._t = Date.now(); RP = j; } return RP; });
  }

  /* ───────────── ① 🔦 오늘 딱 하나 다른 것 ───────────── */
  function liveOf(k){
    var E = window.__ezE, ix = E && E.ix ? E.ix.filter(function(x){ return x.key === k; })[0] : null;
    if (!ix || ix.chg == null) return null;
    var d = today();
    if (ix.day){ var m = /(\d+)\/(\d+)/.exec(ix.day); if (m){ var t = kst(), y = t.getUTCFullYear(); if (+m[1] > t.getUTCMonth() + 1) y--; d = y + "-" + ("0" + m[1]).slice(-2) + "-" + ("0" + m[2]).slice(-2); } }
    return {chg: ix.chg, d: d};
  }
  function series(k){
    var h = PB && PB.hist && PB.hist[k]; if (!h || !h.c || h.c.length < 262) return null;
    var c = h.c.slice(), last = h.last, lv = liveOf(k), asof = last;
    if (lv){
      if (lv.d > last){ c.push(c[c.length - 1] * (1 + lv.chg / 100)); asof = lv.d; }
      else if (lv.d === last){ c[c.length - 1] = c[c.length - 2] * (1 + lv.chg / 100); }
    }
    return {c: c, asof: asof, live: !!lv};
  }
  var RATE = {us10y: 1};
  function oddOne(k){
    var S = series(k); if (!S) return null;
    var c = S.c, N = c.length, out = [];
    if (dGap(today(), S.asof) > 4) return null;   // 묵은 값은 안 씀
    var rate = !!RATE[k];
    function rr(i, m){ if (i - m < 0) return null; return rate ? (c[i] - c[i - m]) * 100 : (c[i] / c[i - m] - 1) * 100; }   // 금리는 bp
    [1, 5, 20].forEach(function(m){
      var x = rr(N - 1, m); if (x == null || Math.abs(x) < (rate ? 1 : 0.05)) return;
      var w = []; for (var i = N - 251; i < N - 1; i++){ var v = rr(i, m); if (v != null) w.push(v); }
      if (w.length < 200) return;
      var k1 = 1; w.forEach(function(v){ if (x > 0 ? v >= x : v <= x) k1++; });
      var sd = Math.sqrt(w.reduce(function(s, v){ return s + v * v; }, 0) / w.length) || 1;
      /* 🩹 12/9 겹친 날 한 번으로 (사용자 「이게 맞어?」 — 20일 수익률은 날마다 겹쳐서 같은 하락이 10번씩 세지던 것)
         오늘보다 크거나 같았던 날들을 g(=max(m,5))거래일 안에 붙어 있으면 한 「구간」으로 묶음
         · 오늘과 이어진 구간(오늘 크기의 60% 넘는 같은 쪽 움직임이 5거래일 넘게 끊기지 않고 이어진 날들 = 지금 진행 중인 같은 하락)은 순위에서 빼고 → 「이보다 컸던 때 n번」
         · 그 구간 안에 오늘보다 깊던 날이 있으면 fresh=false (며칠째 이어지는 같은 움직임 · 오늘 새로 생긴 게 아님) */
      var g = Math.max(m, 5), q = [];
      for (var j = N - 251; j < N - 1; j++){ var vj = rr(j, m); if (vj != null && (x > 0 ? vj >= x : vj <= x)) q.push({i: j, v: vj}); }
      var near = []; for (var j2 = N - 2; j2 >= N - 251; j2--){ var v2 = rr(j2, m); if (v2 == null) break; var lastI = near.length ? near[near.length - 1] : N - 1; if (lastI - j2 > 5) break; if (x > 0 ? v2 > 0 : v2 < 0){ if (Math.abs(v2) >= Math.abs(x) * 0.6) near.push(j2); } }
      var runFrom = near.length ? near[near.length - 1] : N - 1;
      var ep = 0, prevI = -99;
      q.forEach(function(h){ if (h.i >= runFrom) return; if (h.i - prevI > g) ep++; prevI = h.i; });
      var worst = x; near.forEach(function(j3){ var v3 = rr(j3, m); if (x > 0 ? v3 > worst : v3 < worst) worst = v3; });
      out.push({k: k, m: m, x: x, rank: ep + 1, ep: ep, tail: k1 / (w.length + 1) * 100, z: Math.abs(x) / sd,
        run: N - 1 - runFrom + 1, fresh: worst === x, worst: worst});
    });
    var hi = Math.max.apply(null, c.slice(N - 251, N - 1)), lo = Math.min.apply(null, c.slice(N - 251, N - 1));
    if (c[N - 1] > hi) out.push({k: k, m: "hi", x: rr(N - 1, 1), rank: 1, tail: 100 / 251, z: 9});
    if (c[N - 1] < lo) out.push({k: k, m: "lo", x: rr(N - 1, 1), rank: 1, tail: 100 / 251, z: 9});
    out.forEach(function(o){ o.asof = S.asof; o.live = S.live; o.rate = rate; });
    return out;
  }
  var ODD = null;
  /* 🩹 12/8 「오늘」인데 하루 묵은 값이 1등 하던 것 막기 (사용자 「날짜가 잘못됐다」 — 16시에 환율만 12/7 종가로 떠 있었음)
     같은 시간대 무리(아시아 장·환율 / 미국 장) 안에서 가장 새 날짜보다 늦은 값은 「오늘」 후보에서 뺌 → 갱신되면 다시 들어옴 */
  var US_G = {sp500: 1, nasdaq: 1, sox: 1, vix: 1, us10y: 1, gold: 1, wti: 1};
  function grp(k){ return US_G[k] ? "us" : "asia"; }
  function oddAll(){
    if (!PB || !PB.hist) return null;
    var L = [], NEW = {};
    Object.keys(PB.hist).forEach(function(k){ var o = oddOne(k); if (o) L = L.concat(o); });
    L.forEach(function(o){ var g = grp(o.k); if (!NEW[g] || o.asof > NEW[g]) NEW[g] = o.asof; });
    Object.keys(PB.hist).forEach(function(k){ var S = series(k); if (S && dGap(today(), S.asof) <= 4){ var g = grp(k); if (!NEW[g] || S.asof > NEW[g]) NEW[g] = S.asof; } });
    L = L.filter(function(o){ return o.asof >= NEW[grp(o.k)]; });
    if (!L.length) return null;
    /* 🩹 12/9 「오늘 딱 하나 다른 것」인데 며칠째 같은 하락이 1등 하던 것 — 오늘 새로 깊어진(fresh) 것을 앞에, 며칠째 이어지는 건 드문 정도를 절반으로 봄 */
    function eff(o){ return o.tail * (o.fresh === false ? 2 : 1); }
    L.sort(function(a, b){ return eff(a) - eff(b) || b.z - a.z; });
    var seen = {}, top = []; L.forEach(function(o){ if (!seen[o.k] && top.length < 3){ seen[o.k] = 1; top.push(o); } });
    ODD = top; window.__pbOdd = top;
    return top;
  }
  function mTxt(o){ return o.m === "hi" ? "1년 중 가장 높은 종가" : o.m === "lo" ? "1년 중 가장 낮은 종가" : o.m === 1 ? "하루" : o.m + "일"; }
  function xTxt(o){ return o.rate ? (o.x > 0 ? "+" : "−") + Math.abs(o.x).toFixed(0) + "bp" : sg(o.x, 1); }
  function oddHead(o){
    if (o.m === "hi" || o.m === "lo") return NM[o.k] + " — " + mTxt(o);
    return NM[o.k] + " " + mTxt(o) + " " + xTxt(o);
  }
  function oddSub(o){
    if (o.m === "hi" || o.m === "lo") return "지난 250거래일 어느 날보다 " + (o.m === "hi" ? "높게" : "낮게") + " 끝났어요" + (o.k === "usdkrw" ? (o.m === "lo" ? " — 원화가 1년 중 가장 강해요(1달러를 사는 데 드는 원화가 가장 적음)" : " — 원화가 1년 중 가장 약해요(1달러를 사는 데 드는 원화가 가장 많음)") : "");
    var what = (o.m === 1 ? "하루 " : o.m + "일 ") + (o.x > 0 ? "상승" : "하락");
    var side = o.x > 0 ? "상승" : "하락", pct = (o.tail < 1 ? o.tail.toFixed(1) : Math.round(o.tail)) + "%";
    var a = "지난 1년(250거래일) " + (o.m === 1 ? "하루" : o.m + "일") + " 흐름 중 " + side + " 큰 쪽 " + pct + " · " +
      (o.ep ? "이보다 컸던 때 " + o.ep + "번 (같은 " + side + "은 한 번으로 셈)" : "1년 중 이번이 가장 큼");
    if (o.run > 1) a += " · " + o.run + "거래일째 비슷한 " + side + " 이어지는 중" + (o.fresh ? " · 오늘이 가장 큼" : " · 가장 컸던 날 " + xTxt({x: o.worst, rate: o.rate}));
    return a;
  }
  function oddAfter(o){
    var T = PB && PB.odd && PB.odd[o.k]; if (!T || typeof o.m !== "number") return "";
    var lv = o.tail <= 2 ? 2 : o.tail <= 5 ? 5 : 0; if (!lv) return "";
    var r = T["r" + o.m + (o.x > 0 ? "u" : "d") + lv] || (lv === 2 ? T["r" + o.m + (o.x > 0 ? "u" : "d") + "5"] : null); if (!r || !r.n) return "";
    var b = T.base;
    /* 🩹 12/9 표본 정직하게 — pb_today.py 가 같은 움직임 구간을 한 번으로 셈(T.ep=1) · 5번 미만이면 확률처럼 안 보임 · 「평소엔」을 풀어 씀 */
    var rgn = RGT[T.rg] || "";
    if (!T.ep) return "";   // 옛 방식(겹친 날 따로 셈) 숫자는 안 보임 — 새 계산이 올 때까지 칸 숨김
    if (r.n < 5) return "지금처럼 「" + rgn + "」이던 때 이런 움직임은 지난 10년 " + r.n + "번뿐 — 확률로 보긴 일러요";
    return "지금처럼 「" + rgn + "」이던 때 이런 움직임 뒤 5거래일: " + r.n + "번 중 " + Math.round(r.up * r.n / 100) + "번 올랐어요 (평균 " + sg(r.avg, 1) + ")" +
      (b ? " · 「" + rgn + "」 아무 날이나 5일 뒤 오른 비율은 " + b.up + "%" : "") + (r.n < 10 ? " · 사례 적어 참고만" : "");
  }

  /* ───────────── ② 🤝 두 목소리 ───────────── */
  function voices(){
    var S = sayNow(), W = X && X.week; if (!S || !S.markets) return null;
    var rows = [];
    S.markets.slice(0, 2).forEach(function(m){
      var short = null;
      if (W && W[m.key] && W[m.key].alike) short = (W.d2 || W.d5) ? "up" : "none"; else short = "na";
      rows.push({name: m.name, share: m.share, rule: m.share_txt, short: short});
    });
    if (S.us) rows.push({name: "미국", share: S.us.share, rule: S.us.share_txt, short: "na"});
    rows.forEach(function(r){
      r.st = r.short === "up" ? (r.share >= 50 ? "same" : "split") : "rule";
      r.stxt = r.short === "up" ? "5일 신호 위쪽" : r.short === "none" ? "5일 신호 없음" : "5일 신호 검증 안 됨";
    });
    var nS = rows.filter(function(r){ return r.st === "same"; }).length, nX = rows.filter(function(r){ return r.st === "split"; }).length;
    var sum = nX ? "엇갈린 곳 " + nX + " — 숨기지 않고 보여 드려요" : nS ? "같은 쪽 " + nS + "곳 · 확신 높음" : "오늘은 규칙만 말해요 · 짧은 신호 없음";
    return {rows: rows, sum: sum};
  }
  var VI = {same: "🟢 같은 쪽", split: "🟠 엇갈림", rule: "⚪ 규칙만"};

  /* ───────────── ③ ☎️ 오늘의 질문 예보 ───────────── */
  function kr(name){ var a = (K && K.index) || []; for (var i = 0; i < a.length; i++) if (a[i].name === name) return a[i]; return null; }
  function rcent(k, m){ var h = PB && PB.hist && PB.hist[k]; if (!h || !h.c || h.c.length < 3 || dGap(today(), h.last) > 4) return null; var c = h.c, n = c.length; return RATE[k] ? (c[n - 1] - c[n - 1 - (m || 1)]) * 100 : (c[n - 1] / c[n - 1 - (m || 1)] - 1) * 100; }
  function trig(){
    var out = [], td = today();
    if (K && K.date === td) ["코스피", "코스닥"].forEach(function(n, i){ var x = kr(n), k = i ? "kosdaq" : "kospi"; if (x && x.chg != null && Math.abs(x.chg) >= EV[k]) out.push({k: k, chg: x.chg, d: td}); });
    if (U && U.sess && usFresh(U.sess)) (U.index || []).forEach(function(x){ if (/S&P/.test(x.name) && x.chg != null && Math.abs(x.chg) >= EV.sp500) out.push({k: "sp500", chg: x.chg, d: U.sess}); });
    var ix = (X && X.ix) || {};
    ["star50", "hsi", "nasdaq"].forEach(function(k){ var x = ix[k]; if (!x || x.chg == null || !x.asof) return; if (k === "nasdaq" ? !usFresh(x.asof) : x.asof !== td) return; if (Math.abs(x.chg) >= EV[k]) out.push({k: k, chg: x.chg, d: x.asof}); });
    return out;
  }
  function qPick(){
    if (!QA || !QA.items) return [];
    var kp = kr("코스피"), kq = kr("코스닥"), td = today(), kpc = kp && K.date === td ? kp.chg : null;
    var S = sayNow(), F = (S && S.facts) || {}, sp = F.sp500, spd = sp && sp.m200 ? (sp.close / sp.m200 - 1) * 100 : null;
    var sox = null, asia = 0, asiaK = "";
    try { (window.__ezE && __ezE.ix || []).forEach(function(x){ if (x.key === "sox" && x.chg != null) sox = x.chg; if (/^(nikkei|shanghai|shenzhen|star50|chinext|hsi|hscei|hstech)$/.test(x.key) && !x.day && x.chg != null && Math.abs(x.chg) > Math.abs(asia)){ asia = x.chg; asiaK = x.key; } }); } catch(z) {}
    var fx = rcent("usdkrw"), r10 = rcent("us10y"), au = rcent("gold"), oil = rcent("wti");
    var fomc = ((PB && PB.events && PB.events.list) || []).filter(function(x){ return x.kind === "fomc"; })[0];
    var kdd = F.kospi && F.kospi.dd;
    var semiK = null; try { var sv = K && K.date === td ? (K.value || []).filter(function(x){ return /^(005930|000660)/.test(x.s || "") && x.r != null; }) : []; if (sv.length === 2) semiK = (sv[0].r + sv[1].r) / 2; } catch(z) {}
    var R = [
      [/팔아야/, kpc != null && kpc <= -1.5 ? 5 + Math.abs(kpc) : 0, "코스피 " + sg(kpc)],
      [/^지금 사도/, kpc != null && kpc >= 1.5 ? 5 + kpc : 0, "코스피 " + sg(kpc)],
      [/바닥/, kdd != null && kdd <= -20 ? (kpc != null && kpc <= -1 ? 4.5 : 2.2) : 0, "코스피 고점보다 " + sg(kdd, 1)],
      [/200일선/, spd != null && Math.abs(spd) <= 2 ? 6 : 0, "S&P500 200일선과 " + sg(spd, 1)],
      [/한국 반도체/, semiK != null && Math.abs(semiK) >= 2 ? 6 + Math.abs(semiK) / 2 : 0, "삼성전자·하이닉스 평균 " + sg(semiK)],   // 📌 12/22 고정 질문
      [/반도체/, sox != null && Math.abs(sox) >= 3 ? 4 + Math.abs(sox) / 2 : 0, "미 반도체 " + sg(sox)],
      [/금리|연준/, fomc ? 5 : r10 != null && Math.abs(r10) >= 8 ? 4 : 0, fomc ? "FOMC " + md(fomc.d) + "(" + wd(fomc.d) + ")" : "미 10년물 " + (r10 > 0 ? "+" : "−") + Math.abs(r10 || 0).toFixed(0) + "bp"],
      [/환율/, fx != null && Math.abs(fx) >= 0.7 ? 4 + Math.abs(fx) * 2 : 0, "원·달러 " + sg(fx)],
      [/^금 지금/, au != null && Math.abs(au) >= 1.5 ? 4 : 0, "금 " + sg(au)],
      [/유가/, oil != null && Math.abs(oil) >= 3 ? 4 : 0, "유가 " + sg(oil)],
      [/일본·중국·홍콩/, Math.abs(asia) >= 2 ? 4 : 0, (NM[asiaK] || "") + " " + sg(asia)],
      [/외국인/, kpc != null && kpc <= -2 ? 3 : 0, "코스피 " + sg(kpc)],
      [/지켜봐야|중요한 날/, 1.6 + (((PB && PB.events && PB.events.list) || []).length ? 2 : 0), "이번 주 큰 일정"],
      [/현금은 얼마나/, 1.5, "늘 많이 묻는 질문"]
    ];
    var sc = QA.items.map(function(it, i){ var s = 0, why = "", ri = -1; R.forEach(function(r, j){ if (r[0].test(it.q) && r[1] > s){ s = r[1]; why = r[2]; ri = j; } }); return {i: i, q: it.q, a: it.a, s: s, why: why, ri: ri}; })
      .filter(function(x){ return x.s > 0; }).sort(function(a, b){ return b.s - a.s || a.i - b.i; });
    var used = {}, out = [];
    sc.forEach(function(x){ if (out.length < 3 && !used[x.ri]){ used[x.ri] = 1; out.push(x); } });   // 같은 까닭(예: 반도체 질문 둘)은 하나만
    return out;
  }
  function openQ(q){
    if (!window.__qaOpen) return;
    __qaOpen();
    var key = String(q || "").replace(/\s/g, "").slice(0, 9), n = 0;
    var t = setInterval(function(){
      n++; var d = D.getElementById("qasheet"); if (!d || n > 40){ clearInterval(t); return; }
      var L = d.querySelectorAll(".qa-b details.mn-q"); if (!L.length) return;
      clearInterval(t);
      for (var i = 0; i < L.length; i++){ var s = L[i].querySelector("summary"); if (s && s.textContent.replace(/\s/g, "").indexOf(key) >= 0){ L[i].open = true; (function(el){ setTimeout(function(){ el.scrollIntoView({block: "start", behavior: "smooth"}); }, 60); })(L[i]); break; } }
    }, 100);
  }

  /* ───────────── 🧾 오늘의 주문서 · 🔻 깔때기 · 🪜 사다리 (12/7 2차 · 사용자 「다 진행하고 검증하고 진행해」) ─────────────
     주문 = 정본 주식 몫이 마지막 두 종가 사이에 바뀐 곳(pb_today orders · 정본이 더 새것이면 앱이 바로 비교) — 새 판정 없음
     🔻 새 돈 = 검증된 규칙 그대로(지금 주식을 담는 시장에 똑같이 × 그 시장 주식 몫) · 업종·종목은 「사실」(최근 강한 업종 · 컵 돌파 후보)
     🪜 순위 = 13곳 최근 힘(3·6·12개월 평균) — 「위부터 담기」는 ladder_bt 검증 통과 때만 규칙으로 말함(12/7 불합격 → 사실로만) */
  var MK1 = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국", nasdaq: "미국", nikkei: "닛케이", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크", sox: "미 반도체"};
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function ordModel(){
    var G = grid(); if (!G.length) return null;
    var cur = {}; G.forEach(function(g){ if (g.share != null) cur[g.key] = g.share; });
    var O = (PB && PB.orders) || null, LOG = (PB && PB.shares_log) || {}, S = sayNow(), asof = (S && S.asof) || (O && O.asof) || "";
    var ds = Object.keys(LOG).sort(), chg = [];
    if (ds.length && asof > ds[ds.length - 1]){   // 정본이 계산 작업보다 새것 — 지금 화면 몫과 마지막 기록을 바로 비교
      var b = LOG[ds[ds.length - 1]] || {};
      Object.keys(cur).forEach(function(k){ if (b[k] != null && b[k] !== cur[k]) chg.push({k: k, from: b[k], to: cur[k]}); });
    } else if (O) chg = (O.chg || []).slice();
    var seen = {}; chg = chg.filter(function(c){ var k = MK1[c.k] || c.k; if (seen[k]) return false; seen[k] = 1; return true; });   // 미국 = S&P500·나스닥100 한 묶음
    var held = [], rest = [];
    G.forEach(function(g){ if (g.share == null || g.key === "nasdaq") return; (g.share > 0 ? held : rest).push(g); });
    var up = G.filter(function(g){ return g.share != null && g.share < 100 && g.dist != null && g.key !== "nasdaq"; }).sort(function(a, b){ return a.dist - b.dist; })[0];
    var dn = G.filter(function(g){ return g.share != null && g.share > 0 && g.ddn != null && g.key !== "nasdaq"; }).sort(function(a, b){ return a.ddn - b.ddn; })[0];
    return {asof: asof, chg: chg, held: held, rest: rest, up: up, dn: dn, last: (O && O.last) || []};
  }
  function amt(d){ return (d > 0 ? "+" : "−") + Math.abs(Math.round(d)) + "만원"; }
  function ordHtml(){
    var O = ordModel(); if (!O) return "";
    var C = O.chg, h = '<div class="pb-c pb-or ez-no no-clp" data-cz="done" data-xc="1"><span class="pb-hd"><b>🧾 오늘의 주문서</b><span>' + (O.asof ? md(O.asof) + " 종가 판정 · " : "") + '어제와 달라진 것만</span></span>';
    if (C.length){
      var ups = C.filter(function(c){ return c.to > c.from; }), dns = C.filter(function(c){ return c.to < c.from; });
      if (ups.length) h += '<p class="pb-ol up"><i>🟢 늘릴 곳</i><span>' + ups.map(function(c){ return '<b>' + e(MK1[c.k] || c.k) + '</b> 주식 ' + c.from + '% → ' + c.to + '% <em>100만원이면 ' + amt(c.to - c.from) + '</em>'; }).join("<br>") + '</span></p>';
      if (dns.length) h += '<p class="pb-ol dn"><i>🔴 줄일 곳</i><span>' + dns.map(function(c){ return '<b>' + e(MK1[c.k] || c.k) + '</b> 주식 ' + c.from + '% → ' + c.to + '% <em>100만원이면 ' + amt(c.to - c.from) + '</em>'; }).join("<br>") + '</span></p>';
    } else h += '<p class="pb-o0">✋ 오늘 할 일 없음<small>13곳 모두 어제와 같은 몫 — 그대로 들고 가요</small></p>';
    h += '<p class="pb-ol keep"><i>🟡 그대로</i><span><b>담는 곳</b> ' + (O.held.length ? O.held.map(function(g){ return e(MK1[g.key] || g.name) + " " + g.share + "%"; }).join(" · ") : "없음") + '<br><b>쉬는 곳</b> ' + (O.rest.length ? O.rest.map(function(g){ return e(MK1[g.key] || g.name); }).join(" · ") : "없음") + '</span></p>';
    var nx = [];
    if (O.up) nx.push("↑ " + (MK1[O.up.key] || O.up.name) + " " + (O.up.dist <= 0.05 ? "선 넘음 · 종가 확인 중" : n0(O.up.line) + "까지 " + O.up.dist.toFixed(1) + "%"));
    if (O.dn){ var Su = sayNow(), usc = O.dn.key === "sp500" && Su && Su.us && Su.us.cond;
      nx.push("↓ " + (MK1[O.dn.key] || O.dn.name) + " " + (usc ? usc.replace(/이면 줄이기$/, "이면 절반 줄여요") : O.dn.ddn <= 0.05 ? "선 아래 · 종가로 확인되면 줄여요" : "줄이는 선까지 " + O.dn.ddn.toFixed(1) + "%")); }
    if (nx.length) h += '<p class="pb-onx">다음 주문 후보 · ' + e(nx.join(" · ")) + '</p>';
    if (!C.length && O.last.length) h += '<p class="pb-onx">최근 주문 · ' + e(O.last.slice(0, 2).map(function(x){ return md(x.d) + " " + (MK1[x.k] || x.k) + " → 주식 " + x.to + "%"; }).join(" · ")) + '</p>';
    h += '<div class="pb-tg"><button type="button" class="' + (OPN.f ? "on" : "") + '" data-pbopen="f">🔻 새 돈이면</button><button type="button" class="' + (OPN.l ? "on" : "") + '" data-pbopen="l">🪜 힘 순서</button></div>';
    if (OPN.f) h += funnelHtml(O);
    if (OPN.l) h += ladderHtml();
    return h + '</div>';
  }
  /* 🔻 12/16 사용자 「이 부분도 강하고 파워풀해졌으면」 — 새 판정 없이 있는 자료를 더 붙임:
     ① 금액 고르기(100만·1,000만·1억) + 한 문장 + 나눔 막대  ② 업종마다 외국인·기관 5일 순매수(flow_kr.json)·대표 종목(담는 시장 먼저 · 쉬는 시장 종목은 흐리게)·미국은 S&P500 대비
     ③ 컵 돌파 후보가 없거나 늦게 와도 빈칸이 아니게: 종목 자료를 스스로 불러 다시 그림 + 앱 컵 신호의 실제 20일 성적을 시장별로 정직하게 */
  var AMT = (function(){ try { var v = +localStorage.getItem("pb_amt"); return v === 1000 || v === 10000 ? v : 100; } catch(x) { return 100; } })(), PKT = 0;
  var FCOL = ["#2563eb", "#f59e0b", "#14b8a6", "#8b5cf6", "#ef4444", "#0ea5e9", "#84cc16", "#ec4899"];
  var PFM = {kospi: "KR", kosdaq: "KR", sp500: "US", nasdaq: "US", sox: "US", nikkei: "JP", hsi: "HK", hscei: "HK", hstech: "HK", shanghai: "CN", shenzhen: "CN", star50: "CN", chinext: "CN"}, PFN = {KR: "한국", US: "미국", JP: "일본", HK: "홍콩", CN: "중국"};
  function won(v){   // 만원 단위 → 「650만원」「1억 2,000만원」
    v = Math.round(v); if (v < 10000) return v.toLocaleString("en-US") + "만원";
    var u = Math.floor(v / 10000), r = v % 10000; return u + "억" + (r ? " " + r.toLocaleString("en-US") + "만원" : "원");
  }
  function eok(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v), t = a >= 10000 ? (a / 10000).toFixed(1) + "조" : Math.round(a).toLocaleString("en-US") + "억"; return (v > 0 ? "+" : v < 0 ? "−" : "") + t; }
  /* 🧊 12/16 11차 「다 진행하고 섹터랑 종목 부분 더 강화」 — ③ 시장마다 ETF 이름표 · ② 한국 세부 업종·미국 테마·피할 곳·수급 해석 · ③ 종목 세 갈래(☕ 컵 · 🧲 센 업종 수급 · 🪃 바닥 반등) + 컵 신호 지수 대비 성적 · ① 🧺 장바구니 채점 · ⑥ 고객에게 보내기 */
  var ETF = {kospi: ["TIGER 200", "102110"], kosdaq: ["TIGER 코스닥150", "232080"], sp500: ["TIGER 미국S&P500 · TIGER 미국나스닥100", "360750 · 133690"], nikkei: ["TIGER 일본니케이225", "241180"],
    shanghai: ["TIGER 차이나CSI300", "192090", "상해종합 ETF가 없어 본토 대표 지수로"], star50: ["TIGER 차이나과창판STAR50(합성)", "414780"], hstech: ["TIGER 차이나항셍테크", "371160"], hscei: ["TIGER 차이나HSCEI", "245360"], sox: ["TIGER 미국필라델피아반도체나스닥", "381180"]};
  /* 🇺🇸 12/16 미국 업종·테마 대표 종목 한글 이름(sectors.json members 180개 · 이름 없이 「S」처럼 티커만 나오지 않게) */
  var USNM = {"AA":"알코아","AAL":"아메리칸 항공","AAPL":"애플","ABBV":"애브비","ABT":"애보트 래보라토리","ADBE":"어도비","ADSK":"오토데스크","AEM":"애그니코 이글 마인스","ALB":"앨버말","ALNY":"앨나일람","AMAT":"어플라이드 머티어리얼즈","AMD":"AMD(어드밴스드 마이크로 디바이시스)","AMT":"아메리칸 타워","AMZN":"아마존","ANF":"애버크롬비 앤 피치","APP":"앱러빈","ARM":"암 홀딩스 ADR","ASML":"ASML 홀딩 ADR","AVGO":"브로드컴","BA":"보잉","BAC":"뱅크오브아메리카","BKNG":"부킹 홀딩스","BRK-B":"버크셔 해서웨이","BSX":"보스턴 사이언티픽","BWXT":"BWX 테크놀로지스","C":"씨티그룹","CAT":"캐터필러","CCJ":"카메코","CEG":"콘스텔레이션 에너지","CFG":"시티즌스 파이낸셜","CHKP":"체크포인트","CLF":"클리블랜드 클리프스","CME":"CME 그룹","COIN":"코인베이스","COP":"코노코필립스","COST":"코스트코","CRM":"세일즈포스","CRSP":"크리스퍼 테라퓨틱스","CRWD":"크라우드 스트라이크 홀딩스","CSCO":"시스코 시스템즈","CVX":"셰브론","DAL":"델타 항공","DDOG":"데이터도그","DHI":"D.R. 호튼","DIS":"월트 디즈니","DNN":"데니슨 마인스","DUK":"듀크 에너지","DVN":"데번 에너지","ENPH":"엔페이즈 에너지","EOG":"EOG 리소시스","EQIX":"이퀴닉스","ETN":"이튼","EW":"에드워즈 라이프사이언시스","FCX":"프리포트 맥모란","FDX":"페덱스","FITB":"피프스 서드 뱅코프","FNV":"프랑코-네바다","FSLR":"퍼스트 솔라","FTNT":"포티넷","GD":"제너럴 다이내믹스","GE":"GE 에어로스페이스","GEV":"GE 버노바","GOLD":"배릭 골드","GOOGL":"알파벳","GS":"골드만삭스","HBAN":"헌팅턴 뱅크셰어스","HD":"홈디포","HON":"허니웰 인터내셔널","HOOD":"로빈후드","HUBB":"허벨","HUBS":"허브스팟","IBKR":"인터랙티브 브로커스 그룹","INSM":"인스메드","INTC":"인텔","INTU":"인튜이트","ISRG":"인튜이티브 서지컬","JNJ":"존슨앤드존슨","JPM":"제이피모간체이스","KEY":"키코프","KLAC":"KLA","KO":"코카콜라","LEN":"레나","LHX":"L3해리스","LIN":"린드","LLY":"일라이 릴리","LMT":"록히드 마틴","LRCX":"램 리서치","LUV":"사우스웨스트 항공","MA":"마스터카드","MARA":"마라 홀딩스","MCD":"맥도날드","MDB":"몽고DB","MDT":"메드트로닉","META":"메타 플랫폼스","MLM":"마틴 마리에타 머터리얼스","MRK":"머크 앤 코","MRNA":"모더나","MS":"모간스탠리","MSFT":"마이크로소프트","MSTR":"스트래티지","MU":"마이크론","NEE":"넥스트에라 에너지","NEM":"뉴몬트","NET":"클라우드플레어","NFLX":"넷플릭스","NKE":"나이키","NOC":"노스롭 그루만","NOW":"서비스나우","NUE":"뉴코","NVDA":"엔비디아","NVR":"NVR","NXE":"넥스젠 에너지","NXT":"넥스트래커","O":"리얼티 인컴","ODFL":"올드 도미니언","OKLO":"오클로","OKTA":"옥타","ORCL":"오라클","OXY":"옥시덴털","PANW":"팔로 알토 네트웍스","PEP":"펩시코","PG":"P&G(프록터 & 갬블)","PHM":"펄티 그룹","PLD":"프로로지스","PLTR":"팔란티어","PNC":"PNC 파이낸셜 서비스","PWR":"콴타 서비스","QCOM":"퀄컴","QLYS":"퀄리스","REGN":"리제네론 파마슈티컬스","RF":"리전스 파이낸셜","RIOT":"라이엇 플랫폼스","ROK":"로크웰 오토메이션","RTX":"RTX","RUN":"선런","S":"센티넬원","SCCO":"서던 코퍼","SCHW":"찰스 슈왑","SEDG":"솔라엣지","SHOP":"쇼피파이","SHW":"셔윈-윌리엄즈","SLB":"슐럼버거","SMR":"뉴스케일 파워","SNOW":"스노우플레이크","SO":"서던","SQM":"SQM","SRPT":"사렙타","STLD":"스틸 다이내믹스","SYK":"스트라이커","SYM":"심보틱","TEAM":"아틀라시안","TECK":"텍 리소시스","TENB":"테너블","TER":"테라다인","TGT":"타겟","TMUS":"T-모바일 US","TOL":"톨 브라더스","TSLA":"테슬라","TSM":"TSMC","UAL":"유나이티드 에어라인스 홀딩스","UBER":"우버","UEC":"우라늄 에너지","UNH":"유나이티드헬스 그룹","UNP":"유니온 퍼시픽","UPS":"UPS(유나이티드 파셀 서비스)","URI":"유나이티드 렌탈스","USB":"US 뱅코프","V":"비자","VMC":"벌컨 머티리얼즈","VRT":"버티브","VRTX":"버텍스 파마슈티컬","VST":"비스트라","WDAY":"워크데이","WELL":"웰타워","WFC":"웰스파고","WMT":"월마트","WPM":"휘턴 프레셔스 메탈스","XOM":"엑슨모빌 홀딩스","ZION":"자이언스 뱅코프","ZS":"지스케일러"};
  /* 🧹 12/16 ③ 종목 나라 탭 · 한 줄 펼침 상태(그 자리에서 · 다시 그려도 유지) */
  var CT3 = {kr: {f: "🇰🇷", n: "한국", s: "한국", k: /^(kospi|kosdaq)$/}, us: {f: "🇺🇸", n: "미국", s: "미국", k: /^(sp500|nasdaq)$/}, cn: {f: "🇨🇳", n: "중국·홍콩", s: "중·홍", k: /^(shanghai|shenzhen|star50|chinext|hsi|hscei|hstech)$/}, jp: {f: "🇯🇵", n: "일본", s: "일본", k: /^nikkei$/}}, CO3 = ["kr", "us", "cn", "jp"], SXO = {};
  D.addEventListener("toggle", function(ev){ var t = ev.target; if (t && t.classList && (t.classList.contains("pb-sx") || t.classList.contains("pb-bc"))){ var k = t.getAttribute("data-sx"); if (t.open) SXO[k] = 1; else delete SXO[k]; } }, true);
  var CIX = {US: "sp500", JP: "nikkei", CN: "shanghai", HK: "hsi"}, FTXT = "";
  function cupX(perf){   // 컵 신호 20일 뒤 등락 − 같은 20거래일 지수 등락 (시장별) · 지수 종가는 pb_today hist
    var out = {}; try { var S = perf.signals || [], HH = PB && PB.hist; if (!HH) return out;
      S.forEach(function(x){ if (x.r20 == null || !x.d0) return; var k = x.mkt === "KR" ? (/\.KQ$/.test(x.code) ? "kosdaq" : "kospi") : CIX[x.mkt], h = k && HH[k]; if (!h || !h.d || !h.c) return;
        var d = h.d, c = h.c.slice(-d.length), i = d.indexOf(x.d0); if (i < 0){ for (var j = d.length - 1; j >= 0; j--) if (d[j] < x.d0){ i = j; break; } } if (i < 0 || i + 20 >= d.length) return;
        var ex = x.r20 - (c[i + 20] / c[i] - 1) * 100, o = out[x.mkt] = out[x.mkt] || {n: 0, s: 0, w: 0}; o.n++; o.s += ex; if (ex > 0) o.w++; });
      Object.keys(out).forEach(function(k){ out[k].ex = out[k].s / out[k].n; out[k].win = out[k].w / out[k].n * 100; }); } catch(z) {} return out;
  }
  /* 🔎 12/16 사용자 「중국 종목칸이 어디있는겨??」 — 깊이 숨어 있어 메뉴 찾기에서 바로 가게: 오늘으로 가서 🔻 새 돈이면을 열고 🇨🇳 칸까지 내려감 */
  /* 🩹 12/16 사용자 「나오는데 위에 한국종목까지 다시 올라감」 — 칸까지 내려간 뒤 위쪽 칸(컵 후보·최근 주문 등)이 늦게 그려지며 400~500px 밀려 한국 업종이 보였음
     → 정한 시간 동안 그 칸을 화면 위(70px)에 붙잡아 둠 · 손가락으로 만지거나 스크롤하면 바로 멈춤 */
  var PIN = null;
  function pinTo(sel, ms){
    if (PIN) PIN.stop();
    var t0 = Date.now(), alive = true, stop = function(){ alive = false; ["touchstart", "wheel", "keydown", "mousedown"].forEach(function(n){ window.removeEventListener(n, stop, true); }); PIN = null; };
    ["touchstart", "wheel", "keydown", "mousedown"].forEach(function(n){ window.addEventListener(n, stop, true); });
    PIN = {stop: stop};
    (function f(){ if (!alive) return; var b = D.querySelector(sel);
      if (b){ var dy = b.getBoundingClientRect().top - 70; if (Math.abs(dy) > 6) window.scrollTo(0, Math.max(0, window.scrollY + dy)); }
      if (Date.now() - t0 < ms) setTimeout(f, 120); else stop(); })();
  }
  window.__cnGo = function(){
    OPN.f = true; OPN.l = false; OPN.fs = 3; OPN.fc = "cn"; try { localStorage.setItem("pb_open", JSON.stringify(OPN)); } catch(x) {}
    try { if (cur() !== "home" && window.go) go("home"); } catch(x) {}
    var t0 = Date.now(); (function f(){ try { paintHome(); } catch(x) {}
      var b = D.querySelector('[data-pbcn]');
      if (b){ b.classList.add("ms-hi"); setTimeout(function(){ var x = D.querySelector('[data-pbcn]'); if (x) x.classList.remove("ms-hi"); }, 2600); pinTo('[data-pbfc="cn"]', 8000); return; }
      if (Date.now() - t0 < 9000) setTimeout(f, 300); })();
  };
  window.__fnStocks = function(){ try { if (!FL || !SEC) return []; var S = sayNow(), sh = (S && S.shares) || {}, hP = sh.kospi > 0, hQ = sh.kosdaq > 0;
      var top = krSecs().filter(function(x){ return x.r5 > 0; }).sort(function(a, b){ return b.r20 - a.r20; }).slice(0, 6).map(function(x){ return x.name; });
      return FL.stocks.filter(function(s){ return top.indexOf(krSecOf(s.c, s.sec)) >= 0 && (s.m === "Q" ? hQ : hP) && s.f5 > 0 && s.i5 > 0 && s.r20 > 0; }).sort(function(a, b){ return (b.f5 + b.i5) - (a.f5 + a.i5); }).slice(0, 3).map(function(s){ return s.c; }); } catch(x) { return []; } };   // 종목 찾기 화면 바로가기용(③ 🧲 과 같은 기준)
  function fold(k, title, sum, body, open){ var on = open || OPN[k]; return '<button type="button" class="pb-fo' + (on ? " on" : "") + '" data-pbopen="' + k + '" aria-expanded="' + !!on + '"><b>' + title + '</b><span>' + e(sum || "") + '</span><i aria-hidden="true">' + (on ? "▴" : "▾") + '</i></button>' + (on ? body : ''); }
  function flowTag(f){ if (!f) return null; var a = f.f5 > 0, b = f.i5 > 0; return a && b ? ["ok", "🟢 외국인·기관 함께 삼"] : b ? ["mid", "🟡 기관만 삼"] : a ? ["mid", "🟡 외국인만 삼"] : ["bad", "⚠️ 둘 다 파는데 오름"]; }
  /* 🧠 12/17 사용자 「시장, 업종, 종목 다 다 다 중요 · 잘 캐치하기 위해 두뇌 늘 잘 굴려야」 — 매시간 두뇌가 ①②③ 단계마다 「방금 본 것」 한 줄(inbox/msr/market/catch.json · 형식은 inbox/NOTES.md)
     26시간 넘게 묵으면 안 보임 · 누르면 근거 · 관찰일 뿐 규칙·주식 몫은 그대로 */
  function bcHtml(k){ try { var c = BC && BC[k]; if (!c || !c.t || !BC.at) return "";
      var t = new Date(String(BC.at).replace(" ", "T") + ":00+09:00"), age = (Date.now() - t) / 36e5; if (!(age >= -1 && age < 26)) return "";
      var hm = String(BC.at).slice(11, 16), dd = String(BC.at).slice(0, 10), when = (dd === today() ? "" : md(dd) + " ") + hm, sc = BC.score;
      var it = (c.items || []).slice(0, 4).map(function(x){ return '<span class="' + (x.s === "new" ? "nw" : x.s === "out" ? "ot" : "") + '">' + (x.s === "new" ? "🆕 " : x.s === "out" ? "빠짐 " : x.s === "warn" ? "⚠️ " : "") + '<b>' + e(x.n) + '</b>' + (x.w ? ' ' + e(x.w) : '') + '</span>'; }).join("");
      return '<details class="pb-bc" data-sx="bc' + k + '"' + (SXO["bc" + k] ? " open" : "") + '><summary><span class="bc-t"><em>🧠 두뇌가 본 것 · ' + e(when) + '</em><b>' + e(c.t) + '</b></span><i aria-hidden="true">▾</i></summary>' +
        '<div class="bc-b">' + (c.d ? '<p>' + e(c.d) + '</p>' : '') + (it ? '<p class="bc-i">' + it + '</p>' : '') + (c.next ? '<p class="bc-n">👀 다음에 볼 것 · ' + e(c.next) + '</p>' : '') +
        '<small>두뇌가 매시간 자료를 보고 적는 관찰 — 사는 신호 아님 · 주식 몫 규칙은 그대로' + (sc && sc.n >= 5 ? ' · 5거래일 뒤 채점 ' + sc.n + '번 중 ' + sc.hit + '번 맞음' : ' · 5거래일 뒤 스스로 채점해 성적을 여기 적어요') + '</small></div></details>';
    } catch(z) { return ""; } }
  /* 🔋 12/17 사용자 「둘 다 바꿔」 ① 야후 업종표가 배터리 셀·소재를 「전기장비」로 넣어 🇰🇷 전력장비 대표에 LG에너지솔루션·에코프로비엠이 나왔음
     → 2차전지 종목코드는 「2차전지」로 (subsec.py KR_BATT 와 같은 목록) · 업종 목록(compass)에 아직 2차전지가 없으면 flow_kr 시총 상위 300으로 나눠 시총가중 다시 셈(subsec.py kr_sec_list 와 같은 셈) */
  var KRB = {"373220":1,"006400":1,"003670":1,"247540":1,"066970":1,"020150":1,"450080":1,"086520":1,"361610":1,"005070":1,"348370":1,"078600":1,"278280":1,"393890":1,"121600":1,"336370":1};
  function krSecOf(c, sec){ return KRB[String(c || "").slice(0, 6)] ? "2차전지" : sec; }
  function krSecs(){
    var L = ((SEC && SEC.compass && SEC.compass.KR && SEC.compass.KR.sectors) || []).filter(function(x){ return x.r20 != null; }).map(function(x){ var o = {}; for (var k in x) o[k] = x[k]; return o; });
    if (!FL || !FL.stocks || L.some(function(x){ return x.name === "2차전지"; })) return L;
    var S = FL.stocks.filter(function(x){ return x.r20 != null && x.mc; });
    function w(xs, k){ var t = 0, v = 0; xs.forEach(function(x){ if (x[k] != null){ t += x.mc; v += x[k] * x.mc; } }); return t ? Math.round(v / t * 100) / 100 : null; }
    var hit = {}; S.forEach(function(x){ if (KRB[x.c]) hit[x.sec] = 1; });
    L.forEach(function(x){ if (!hit[x.name]) return; var all = S.filter(function(y){ return y.sec === x.name; }), rest = all.filter(function(y){ return !KRB[y.c]; }), am = 0, rm = 0;
      all.forEach(function(y){ am += y.mc; }); rest.forEach(function(y){ rm += y.mc; });
      if (rest.length >= 3 && am && 1 - rm / am >= 0.1){ x.r20 = w(rest, "r20"); x.r5 = w(rest, "r5"); x.adj = 1; delete x.r1; } });
    var b = S.filter(function(y){ return KRB[y.c]; }); if (b.length >= 3) L.push({name: "2차전지", r20: w(b, "r20"), r5: w(b, "r5"), adj: 1});
    return L;
  }
  /* 🚥 12/21 A12/21-1 종목리포트 첫 줄(ux1221.js)이 ② 업종을 깔때기와 같은 자·같은 순서로 쓰게 — 새 계산 없음
     한국: flow_kr 시총 상위 300 종목의 업종(2차전지 나눔 반영) · 20일 등락 순위 · 「센 업종 3」 = 아래 funnelHtml 의 strong(5일 + · 20일 센 순) 앞 3
     미국: sectors.json 11개 섹터(members.us) 20일 순위 · 「센 업종」 = funnelHtml 의 us(50일선 위 섹터 2 + 테마 2) · 반도체 테마(SMH) 종목이면 sox 표시 */
  window.__fnSecOf = function(code, us){
    return load().then(function(){ try {
      if (!us){ var c6 = String(code || "").slice(0, 6), s = FL && FL.stocks ? FL.stocks.filter(function(x){ return x.c === c6; })[0] : null; if (!s || !SEC) return null;
        var nm = krSecOf(s.c, s.sec), all = krSecs().slice().sort(function(a, b){ return b.r20 - a.r20; }), i = all.map(function(x){ return x.name; }).indexOf(nm); if (i < 0) return null;
        var top3 = all.filter(function(x){ return x.r5 > 0; }).slice(0, 3).map(function(x){ return x.name; });
        return {f: "🇰🇷", name: nm, rank: i + 1, n: all.length, r20: all[i].r20, hot: top3.indexOf(nm) >= 0, day: FL.day || ""}; }
      var R = (SEC && SEC.rows) || [], rk = SEC && SEC.sectors_rank || [], t = String(code || "").toUpperCase(), has = function(x){ return ((x.members && x.members.us) || []).some(function(m){ return String(m.t).toUpperCase() === t; }); };
      var secs = R.filter(function(x){ return rk.indexOf(x.sym) >= 0 && x.r20 != null; }).sort(function(a, b){ return b.r20 - a.r20; }), me = secs.filter(has)[0];
      var hotU = R.filter(function(x){ return rk.indexOf(x.sym) >= 0 && x.above50 && x.r20 != null; }).sort(function(a, b){ return b.r20 - a.r20; }).slice(0, 2)
        .concat(R.filter(function(x){ return x.kind === "테마" && x.above50 && x.r20 != null && x.rs20 != null; }).sort(function(a, b){ return b.rs20 - a.rs20; }).slice(0, 2));
      var th = hotU.filter(function(x){ return x.kind === "테마" && has(x); })[0], semi = R.some(function(x){ return x.sym === "SMH" && has(x); });
      if (!me && !th && !semi) return null;
      return {f: "🇺🇸", name: me ? (me.name || me.sym) : "", rank: me ? secs.indexOf(me) + 1 : null, n: secs.length, r20: me ? me.r20 : null, hot: !!me && hotU.indexOf(me) >= 0, theme: th ? th.name : "", semi: semi, day: SEC.asof || ""};
    } catch(x) { return null; } });
  };
  /* 📈 12/22 사용자 「추세 추종 매매의 관점에서 각 시장의 가장 강한 업종과 가장 강한 종목들의 선정이 아주 중요 · 시황·두뇌와 합심」
     archive/x/trend.json (trend_pick.py ← 나침반 추세 칸) — 20일 등락만 보면 「한 달만 튄 반등」과 「석 달·여섯 달째 오르는 추세」가 섞여서, 업종마다 1·3·6개월을 그 나라 지수와 견줘 상태를 가름
     T 추세(1·3·6개월 모두 셈) · N 새 추세(1·3개월) · B 반등(한 달만) · P 눌림(석 달 오름 · 한 달 쉼) · W 약함 — 서버 실험 k1222_trend 와 같은 정의 · 🧠 두뇌는 catch.json lead 에 나라마다 한 줄 */
  var TST = {T: ["📈 추세", "t-ok"], N: ["🌱 새 추세", "t-ok"], B: ["🪃 한 달 반등", "t-mid"], P: ["⏸ 눌림", "t-mid"], W: ["추세 약함", "bad"]};
  var TMK = [["KR", "🇰🇷", "한국", "kr", /^(kospi|kosdaq)$/], ["US", "🇺🇸", "미국", "us", /^(sp500|nasdaq)$/], ["JP", "🇯🇵", "일본", "jp", /^nikkei$/], ["CN", "🇨🇳", "중국 본토", "cn", /^(shanghai|shenzhen|star50|chinext)$/], ["HK", "🇭🇰", "홍콩", "cn", /^(hsi|hscei|hstech)$/]];
  function trM(k){ var m = TRD && TRD.mk && TRD.mk[k]; return m && m.day && dGap(today(), m.day) <= 5 ? m : null; }
  function trOf(k, name){ var m = trM(k), A = (m && m.all) || []; for (var i = 0; i < A.length; i++) if (A[i].n === name) return A[i]; return null; }
  function trTag(a){ if (!a) return null; var t = TST[a.st] || TST.W, x = a.e || [];
    return [t[1], t[0] + (a.st === "T" ? " — 1·3·6개월 모두 지수보다 셈" : a.st === "N" ? " — 1·3개월 지수보다 셈(여섯 달은 아직)" : a.st === "B" ? (a.m && a.m[1] <= 0 ? " — 석 달은 아직 " + sg(a.m[1], 0) : " — 석 달은 지수보다 " + sg(x[1], 0) + "p") : a.st === "P" ? " — 석 달은 세지만 이번 달은 쉼" : (a.m ? " — 한 달 " + sg(a.m[0], 0) + " · 석 달 " + sg(a.m[1], 0) : " — 석 달 지수보다 " + sg(x[1], 0) + "p"))]; }
  function trCode(s){ return String(s || "").replace(/\.(KS|KQ|T|HK|SS|SZ)$/, ""); }
  function trBL(k){ try { var L = BC && BC.lead && BC.lead[k]; if (!L || !(L.t || L.sec)) return null; if (!BC.at || (Date.now() + 9 * 3600e3 - new Date(String(BC.at).replace(" ", "T") + ":00Z").getTime()) > 26 * 3600e3) return null; return L; } catch(z) { return null; } }
  /* 🧠 12/22 사용자 「시황 두뇌 돌 때 같이 생각하게 · 같이 바뀌고 같이 업데이트」 — 두뇌가 매시간 나라마다 고른 흐름 좋은 업종(sec)·종목(stk)·한 줄(t)·근거(w) · 기계가 꼽은 곳과 다르면 「다르게 봄」 */
  function trBrain(k, mach){ var L = trBL(k); if (!L) return ""; var diff = L.sec && mach && L.sec !== mach;
    return '<p class="pb-tb">🧠 두뇌 ' + e(String(BC.at).slice(11, 16)) + (L.sec ? ' · <b>' + e(L.sec) + '</b>' + (diff ? ' <i>기계와 다르게 봄</i>' : '') : '') + (L.t ? ' — ' + e(L.t) : '') + (L.w ? '<small>' + e(L.w) + '</small>' : '') + '</p>'; }
  function trNow(m, ix){ var n = m && m.now; if (!n || !n.top || !n.top.length) return "";
    var one = function(x){ return e(x.n) + ' ' + sg(x.r) + (x.st && TST[x.st] ? '(' + TST[x.st][0].replace(/^\S+\s/, "") + ')' : ''); };
    return '<p class="pb-f2">📡 ' + (n.open ? '지금 ' : '') + md(n.date) + ' ' + e(n.t || "") + ' 오늘 센 업종 · ' + n.top.map(one).join(" · ") + (n.chg != null ? ' · ' + e(n.ix || ix || "지수") + ' ' + sg(n.chg) : '') + '</p>' +
      ((n.near || []).length ? '<p class="pb-f2">🌱 반등에서 추세로 넘어오는 중일 수 있는 곳(석 달 지수 대비 −5%p 안 · 오늘도 지수보다 셈) · ' + e(n.near.join(" · ")) + '</p>' : '') +
      ((n.weak || []).length ? '<p class="pb-fv bad">⚠️ 추세 업종이 오늘 지수보다 2%p 넘게 약해요 · ' + e(n.weak.join(" · ")) + '</p>' : ''); }
  /* ② 맨 위 — 나라마다 추세 주도 업종 한 줄(누르면 근거·추세 종목·한 달만 튄 곳) */
  function trendSecHtml(H, sx, ln){
    var rows = [], day = "", heat = false;
    TMK.forEach(function(M){ var m = trM(M[0]); if (!m) return; day = day > m.day ? day : m.day; if (m.src === "heat") heat = true;
      var on = H.some(function(g){ return M[4].test(g.key); }), L = m.lead || [], t = L[0], rest = on ? "" : " · 😴 쉼";
      var lst = function(A, i){ return A.map(function(o){ return e(o.name) + " " + sg(o.m[i], 0); }).join(" · "); };
      var tail = (L.length > 1 || (m.more || []).length ? '<p class="pb-f2">그다음 · ' + e(L.slice(1).map(function(o){ return o.name; }).concat(m.more || []).slice(0, 5).join(" · ")) + '</p>' : '') +
        ((m.bounce || []).length ? '<p class="pb-f2">🪃 한 달만 튄 곳(석 달은 지수보다 약함) · ' + (m.bounce || []).map(function(o){ return e(o.name) + ' 한 달 ' + sg(o.m[0], 0) + '·석 달 ' + sg(o.m[1], 0); }).join(" · ") + '</p>' : '') +
        ((m.pull || []).length ? '<p class="pb-f2">⏸ 눌림(석 달 오름 · 이번 달 쉼) · ' + lst(m.pull, 1) + '</p>' : '') +
        '<p class="pb-f2">업종 ' + ((m.all || []).length) + '곳 중 추세 ' + ((m.cnt.T || 0) + (m.cnt.N || 0)) + ' · 반등 ' + (m.cnt.B || 0) + ' · 눌림 ' + (m.cnt.P || 0) + ' · 약함 ' + (m.cnt.W || 0) + ' · ' + e(m.ix || "지수") + ' 1·3·6개월 ' + sg(m.bx[0], 0) + ' · ' + sg(m.bx[1], 0) + ' · ' + sg(m.bx[2], 0) + '</p>';
      if (!t){ rows.push(sx("T" + M[0], ln(M[1] + " " + M[2], "", '추세 업종 없음' + rest, "–", ""), '<div class="pb-fr"><p class="pb-f2">1·3개월 모두 오르면서 지수보다 센 업종이 지금은 없어요 — 억지로 고르지 않아요</p>' + trNow(m) + tail + '</div>') + trBrain(M[0], null)); return; }
      var chips = (t.a50 != null ? '<span class="' + (t.a50 >= 50 ? "up" : "") + '">50일선 위 ' + t.a50 + '%</span>' : '') + (t.al != null ? '<span>정배열 ' + t.al + '%</span>' : '') + (t.nh != null ? '<span>1년 고점 근처 ' + t.nh + '%</span>' : '');
      rows.push(sx("T" + M[0], ln(t.name, M[1] + " " + M[2], (TST[t.st] || TST.W)[0] + (t.d != null ? ' · 오늘 <b class="' + cl(t.d) + '">' + sg(t.d) + '</b>' : '') + rest, sg(t.m[1], 0), cl(t.m[1])),
        '<div class="pb-fr"><p class="pb-f2">1·3·6개월 ' + sg(t.m[0], 0) + ' · ' + sg(t.m[1], 0) + ' · ' + sg(t.m[2], 0) + ' · 지수보다 ' + sg(t.e[0], 0) + 'p · ' + sg(t.e[1], 0) + 'p · ' + sg(t.e[2], 0) + 'p</p>' +
        (chips ? '<p class="pb-fc">' + chips + '</p>' : '') + trNow(m) +
        (t.solo ? '<p class="pb-fv bad">⚠️ 한 종목이 끈 업종 — ' + e(t.solo.n) + ' 한 달 ' + sg(t.solo.r1, 0) + '(시총 가중 ' + sg(t.solo.cw, 0) + ' · 큰 종목 가운데값 ' + sg(t.m[0], 0) + ')</p>' : '') +
        ((t.lead || []).length ? '<p class="pb-fk"><em>추세 종목(석 달)</em>' + t.lead.map(function(x){ return '<span>' + e(x.n) + ' <i class="' + cl(Math.round(x.r3)) + '">' + sg(x.r3, 0) + '</i></span>'; }).join("") + '</p>' : '') + tail + '</div>') + trBrain(M[0], t.name)); });
    if (!rows.length) return "";
    return '<p class="pb-fg">📈 추세 주도 업종 — 나라마다 한 곳 <small>한 달만이 아니라 석 달·여섯 달도 그 나라 지수보다 센 곳 · 오른쪽 = 석 달 등락 · ' + md(day) + ' 종가 · 📡 오늘 등락은 장중 10분마다 · 🧠 두뇌가 매시간 같이 봄' + (heat ? ' · 시총 가중 어림(큰 종목 가운데값·추세 종목은 다음 시세 계산 뒤)' : ' · 업종 큰 30종목 가운데값') + '</small></p><div class="pb-sxl">' + rows.join("") + '</div>' + trvHtml(fold);
  }
  /* ③ 나라 탭 맨 위 — 추세 주도 종목(정배열 · 1년 고점 10% 안 · 석 달 지수보다 셈 · 석 달 오른 순) */
  /* 🧪 12/22 k1222_trend 결과로 나라마다 한마디 — 한국·미국만 과거 검증이 있음(일본·중국·홍콩은 종목 목록이 없어 못 함) */
  function trPass(k){ try { var o = TRL && TRL[k === "KR" ? "kr" : k === "US" ? "us" : "x"]; if (!o) return k === "KR" || k === "US" ? "" : " · 과거 검증 자료 없음 · 참고만";
      var b = o.stock.tr, v = b.vs_now.e20.alhi.bear; return b.pass.alhi ? " · 과거 검증 통과(20일 오른 순보다 " + sg(v.diff) + "p · " + v.n + "번)" : " · ⚠️ 과거 검증 불합격(20일 오른 순보다 " + sg(v.diff) + "p) · 참고만"; } catch(z) { return ""; } }
  /* 🧺 12/23 사용자 「해봐」 — 종목 칸을 「이긴 비율」이 아니라 「묶음 평균」으로. 서버 실험 k1223_basket(추세 업종 정배열+고점 근처 종목을 몇 개 묶나 · 60거래일 뒤 지수 대비 · 지수 200일선 아래 장)
     채택 기준은 실험 전에 고정(평균이 앞·뒤 둘 다 + · 「20일 오른 순」보다 낮지 않음 · 3개 묶음보다 나쁜 10% 구간이 1.5%p↑ 얕음). 한국 = 화면의 5개 묶음(업종당 2개까지) 채택 · 미국 = 채택 없음(참고만) · 숫자는 결과 파일 그대로 */
  function trBk(k){ try { var o = TRB && TRB[k === "KR" ? "kr" : k === "US" ? "us" : "x"]; if (!o || o.err || !o.mode) return null;
      var b = function(m){ var x = o.mode[m] && o.mode[m].e60 && o.mode[m].e60.bear; return x && x.n ? x : null; }, one = o.single && o.single.e60 && o.single.e60.bear;
      return {ok: o.adopt === "sec2_5", bk: b("sec2_5"), now: b("now"), one: one && one.n ? one : null}; } catch(z) { return null; } }
  function trBkHtml(k, n){ var B = trBk(k); if (!B || !B.bk) return "";
    var w = function(x){ return '10번 중 ' + Math.round(x.win / 10) + '번'; };
    if (B.ok) return '<p class="pb-fz">🧺 <b>한 종목만 고르지 말고 ' + (n > 1 ? n + '개를 ' : '') + '나눠 담는 묶음</b>이에요 · 과거 60거래일 뒤 지수보다 평균 <b class="' + cl(B.bk.ex) + '">' + sg(B.bk.ex) + 'p</b> · ' + w(B.bk) + ' 이김' +
      '<small> · 같은 비중 ' + B.bk.n + '번 · 나쁜 10번 중 1번은 ' + sg(B.bk.bad10) + 'p 아래' + (B.one ? ' · 한 종목만 골랐다면 평균 ' + sg(B.one.ex) + 'p · ' + w(B.one) + ' · 나쁜 때 ' + sg(B.one.bad10) + 'p — 가끔 크게 오르는 종목이 평균을 끌어서 하나만 고르면 놓치기 쉬워요' : '') + '</small></p>';
    return '<p class="pb-fz">🧺 묶어 담아도 과거엔 나아지지 않았어요 · 5개 묶음 60거래일 뒤 지수 대비 평균 ' + sg(B.bk.ex) + 'p' + (B.now ? ' · 「20일 오른 순 3개」 ' + sg(B.now.ex) + 'p' : '') + ' <small>(' + B.bk.n + '번 · 지수 200일선 아래 장) · 참고만</small></p>'; }
  /* 🪃 12/23 사용자 「바꿔야 한다고 생각되면 바꿔」 — 「50일선 +20%↑ = 되밀릴 수 있어요·눌림 기다림」은 서버 실험 k1223_pull 에서 뒷받침되지 않음(한국 20~50% 자리가 0~10% 자리보다 나았고, 눌림 기다리기는 60일 −4.1%p).
     경고는 「50% 넘게 달아난 자리」에만 — 과거에 반반이고 크게 갈린 자리. 숫자는 결과 파일(거리별 b50 · 60거래일 · 지수 200일선 아래 장) 그대로 · 20번이 안 되면 숫자 없이 */
  function trFar(k){ try { var o = TRP && TRP[k === "KR" ? "kr" : k === "US" ? "us" : "x"], x = o && o.bucket && o.bucket.b50 && o.bucket.b50.e60 && o.bucket.b50.e60.bear;
      if (x && x.n >= 20) return '<p class="pb-f2">이만큼 달아난 자리는 과거에 반반이었고 크게 갈렸어요 · 60거래일 뒤 지수 이긴 비율 ' + x.win + '% · 가운데값 ' + sg(x.med) + 'p · 나쁜 10번 중 1번은 ' + sg(x.bad10) + 'p 아래(' + x.n + '번)</p>';
      return '<p class="pb-f2">이만큼 달아난 자리는 과거 사례가 적어 좋다·나쁘다 말하기 어려워요</p>'; } catch(z) { return ""; } }
  /* 🎯 12/24 사용자 「그냥 각 시장마다 솔직한 확률 넣어서 올리자」 — ③ 종목 나라 탭 맨 위 「이 시장의 솔직한 확률」
     archive/x/p70.json(서버 실험 k1224_dip · k1224_thrust · k1224_cn · k1223_basket 요약 · 숫자 그대로) — 합격·불합격을 가리지 않고 시장마다 그대로 보여 줌. 파일이 없으면 칸이 안 나옴.
     🚀 시장이 확 살아난 뒤(오른 종목 비율 10일 평균 40%↓ → 10거래일 안 61.5%↑) 6개월 지수 · 🪂 강한 종목(정배열·고점 15% 안·석 달 셈) 급락(RSI(2)<5) 다음 날 시가 → 5일 평균 위 첫 종가
     🧺 추세 종목 5개 묶음 60거래일 뒤 지수 대비(한국·미국만) · 큰 숫자가 빨강 = 미리 정한 기준 통과 */
  var P7C = {kr: ["kr"], us: ["us"], cn: ["cn", "hk", "cnt"], jp: ["jp"]};
  function p70Html(c, sx, ln, grpH){ try { var mk = P70 && P70.mk, ks = (P7C[c] || []).filter(function(k){ return mk && mk[k]; }); if (!ks.length) return "";
      var md = function(d){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ""); return m ? (m[1] === String(P70.at).slice(0, 4) ? "" : m[1].slice(2) + "/") + (+m[2]) + "/" + (+m[3]) : ""; },
          at = md(P70.at), many = ks.length > 1, rows = [];
      ks.forEach(function(k){ var o = mk[k], t = o.thrust, d = o.dip, b = o.bask, pre = "", mny = false, rk = [], sm = [];   // 시장이 여럿인 탭(중·홍)은 시장마다 한 줄로 접어 둠
        if (t && t.n6){ var df = t.up6 - t.b6, v = t.ok ? "✅ 미리 정한 기준 통과" : df < 0 ? "아무 날보다 오히려 낮았어요" : df < 10 ? "아무 날 산 것과 차이가 작아요" : t.up12 - t.b12 < 10 ? "6개월은 높지만 12개월은 아무 날과 차이가 작아요 — 기준 미달" : "기준 미달";
          sm.push("🚀 " + t.up6 + "%"); rk.push(sx("p7t" + k, ln("🚀 " + pre + (mny ? "시장 급반전 뒤 6개월" : "시장이 확 살아난 뒤 6개월"), "", t.n6 + "번 · 아무 날 " + t.b6 + "%" + (t.ok ? " · ✅" : ""), t.up6 + "%", t.ok ? "up" : ""),
            '<div class="pb-fr"><p class="pb-f2">오르는 종목 비율(10일 평균)이 40% 아래에서 10거래일 안에 61.5% 위로 뛴 다음 날 지수(' + e(o.ix) + ')를 샀다면 · ' + e(t.first) + '년~</p>' +
            '<p class="pb-fc"><span>6개월 뒤 오름 ' + t.up6 + '%</span><span class="' + cl(t.avg6) + '">평균 ' + sg(t.avg6) + '</span><span class="dn">가장 나빴던 때 ' + sg(t.worst6) + '</span><span>12개월 뒤 ' + t.up12 + '% · ' + sg(t.avg12) + '</span><span>아무 날 ' + t.b6 + '% · ' + t.b12 + '%</span></p>' +
            '<p class="pb-f2">' + v + (t.n6 < 15 ? ' · 표본이 ' + t.n6 + '번뿐' : '') + (t.last ? ' · 마지막 신호 ' + md(t.last) : '') +
            (t.pend || []).map(function(x){ return ' · ' + md(x.d) + ' 신호는 채점 전' + (x.r != null ? '(' + at + '까지 ' + sg(x.r) + ')' : ''); }).join("") + '</p></div>')); }
        var cp = o.cop; if (cp && cp.n6){ /* 🌀 12/24 사용자 「그리고 코폭곡선 넣어보자」 — 코폭 곡선(월 · 14개월+11개월 등락의 10개월 가중평균)이 0 아래에서 위로 꺾인 달 말 → 지수 6개월 · 서버 실험 k1224_mkt2 · 지금 값은 p70_state.json(매일) */
          var cd = cp.up6 - cp.b6, cs = (P7S && P7S.mk && P7S.mk[k] && P7S.mk[k].cop) || null,
              cv = cp.ok ? "✅ 미리 정한 기준 통과" : cp.n6 < 8 ? "표본 부족(" + cp.n6 + "번) — 판단 못 함" : cd < 0 ? "아무 날보다 오히려 낮았어요" : cd < 10 ? "아무 날 산 것과 차이가 작아요" : (cp.an < 3 || cp.bn < 3) ? "높지만 한쪽 구간 신호가 3번이 안 돼요(~2015 " + cp.an + "번 · 2016~ " + cp.bn + "번) — 기준 미달" : "기준 미달(앞·뒤 구간)";
          sm.push("🌀 " + cp.up6 + "%"); rk.push(sx("p7c" + k, ln("🌀 " + pre + (mny ? "코폭 신호 뒤 6개월" : "코폭 곡선 신호 뒤 6개월"), "", cp.n6 + "번" + (cp.n6 < 8 ? "뿐" : "") + " · 아무 날 " + cp.b6 + "%" + (cp.ok ? " · ✅" : ""), cp.up6 + "%", cp.ok ? "up" : ""),
            '<div class="pb-fr"><p class="pb-f2">지수(' + e(o.ix) + ')의 14개월·11개월 등락을 더해 10개월 가중평균한 값이 0 아래에서 위로 꺾인 달 말 다음 날 샀다면 · ' + e(cp.first) + '년~ · 긴 하락 뒤 돌아서는지 보는 월 단위 신호</p>' +
            '<p class="pb-fc"><span>6개월 뒤 오름 ' + cp.up6 + '%</span><span class="' + cl(cp.avg6) + '">평균 ' + sg(cp.avg6) + '</span><span class="dn">가장 나빴던 때 ' + sg(cp.worst6) + '</span><span>12개월 뒤 ' + cp.up12 + '% · ' + sg(cp.avg12) + '</span><span>아무 날 ' + cp.b6 + '% · ' + cp.b12 + '%</span></p>' +
            '<p class="pb-f2">' + cv + (cp.last ? ' · 마지막 신호 ' + md(cp.last) : '') + '</p>' +
            (cs ? '<p class="pb-f2">지금: 지난달 말 ' + sg(cs.pv).replace("%", "") + (cs.pv < 0 ? '(0 아래)' : '(0 위 — 신호가 나올 자리가 아님)') + (cs.cv != null ? ' · 이번 달 잠정 ' + sg(cs.cv).replace("%", "") : '') +
              (cs.sig6 ? ' · 🔔 최근 6개월 안 신호(' + md(cs.last) + ')' : cs.soon ? ' · ⏳ 이번 달이 이대로 끝나면 신호' : cs.pv < 0 ? (cs.cv != null && cs.cv > cs.pv ? ' · 오르는 중이나 아직 신호 아님' : ' · 아직 내려가는 중') : '') + '</p>' : '') + '</div>')); }
        if (d && d.n){ sm.push("🪂 " + d.win + "%"); rk.push(sx("p7d" + k, ln("🪂 " + pre + (mny ? "강한 종목 급락 반등" : "강한 종목 급락 뒤 반등"), "", d.n.toLocaleString() + "번 · 한 번 " + sg(d.avg, 2) + (d.ok ? " · ✅" : ""), d.win + "%", d.ok ? "up" : ""),
            '<div class="pb-fr"><p class="pb-f2">정배열 · 1년 고점 15% 안 · 석 달 지수보다 센 종목이 2~3일 급락(RSI(2) 5 아래)한 다음 날 시가에 사서, 종가가 5일 평균 위로 올라온 날 팔았다면(길어도 10일 · 비용 0.3%)</p>' +
            '<p class="pb-fc"><span>이김 ' + d.win + '%</span><span>~2015 ' + d.wa + '% · 2016~ ' + d.wb + '%</span><span class="up">벌 때 ' + sg(d.aw) + '</span><span class="dn">잃을 때 ' + sg(d.al) + '</span><span class="dn">가장 나빴던 거래 ' + sg(d.worst) + '</span><span>평균 ' + d.days + '일</span></p>' +
            '<p class="pb-f2">' + (d.ok ? '✅ 미리 정한 기준 통과' : '70% 기준 미달(앞·뒤 구간 둘 다 70%↑ 여야 함)') + ' · 같은 종목을 아무 날 사면 ' + d.bw + '% · ' + sg(d.ba, 2) + ' · 5일 뒤에 팔면 ' + d.h5w + '% · ' + sg(d.h5a, 2) + ' — 이긴 비율의 일부는 「반등하면 바로 파는 법」이 만든 숫자예요(뜻 없는 무작위 시세로도 60%)</p></div>')); }
        var G = o.grp; if (G && G.st){ /* 🧺 12/24 「ㅇㅇ 넣어」 — 묶음으로 6개월 들었을 때 오를 확률 + 지금 어느 조건인지(archive/x/p70_state.json 매일 · 없으면 p70.json 기준일 값) · 서버 실험 k1224_chain */
          var S7 = (P7S && P7S.mk && P7S.mk[k]) || null, cur = (S7 && S7.cur) || G.cur, z6 = S7 && S7.z6 != null ? S7.z6 : G.z6, zl = (S7 && S7.zlast) || (z6 ? G.zlast : null), sAs = md((S7 && S7.asof) || G.asof),
              MNM = {m2: "200일선·50일선 위", m1: "200일선 위", m4: "200일선 아래·50일선 위", m5: "200일선·50일선 아래"}, c2 = G.st[cur] && G.st[cur].k2, b0 = G.st.m0 && G.st.m0.k0, top = G.st.m2 && G.st.m2.k2, z0 = G.st.m3 && G.st.m3.k0;
          if (c2 && b0){ var okc = c2.a >= 70 && c2.b >= 70 && c2.nd >= 120, few = function(x){ return x && x.nd < 120 ? " · 표본 적음" : ""; };
            sm.push("🧺 " + c2.d + "%"); rk.push(sx("p7g" + k, ln("🧺 " + pre + (mny ? "묶음 6개월" : "강한 종목 묶음 6개월"), "", "지금 " + MNM[cur] + " · 종목 하나 " + G.one + "%" + (okc ? " · ✅" : ""), c2.d + "%", okc ? "up" : ""),
              '<div class="pb-fr"><p class="pb-f2">정배열 · 1년 고점 10% 안 종목을 그날 전부 같은 비중으로 사서 6개월(126거래일) 들었을 때, 묶음 평균이 산 값보다 오른 날의 비율 · 지수(' + e(o.ix) + ')가 어디 있느냐에 따라</p>' +
              '<p class="pb-fc">' + ["m2", "m1", "m4", "m5"].map(function(m){ var x = G.st[m] && G.st[m].k2; return x ? '<span class="' + (m === cur ? "up" : "") + '">' + (m === cur ? "▶ 지금 · " : "") + MNM[m] + ' ' + x.d + '%' + few(x) + '</span>' : ''; }).join("") + '</p>' +
              '<p class="pb-f2">' + MNM[cur] + '일 때 ~2015 ' + c2.a + '% · 2016~ ' + c2.b + '% · ' + c2.nd + '일 · 기준일 ' + sAs + (okc ? ' · ✅ 앞·뒤 둘 다 70%↑' : ' · 앞·뒤 둘 다 70%↑ 는 아님') + '</p>' +
              '<p class="pb-fc"><span>종목 하나 ' + G.one + '%</span><span>아무 종목 묶음 ' + b0.d + '%</span></p>' +
              '<p class="pb-f2">한 종목 대신 묶음으로 담는 것이 확률을 가장 크게 올렸어요(' + G.one + '% → ' + b0.d + '%). 종목 하나는 시장·업종·종목 조건을 다 얹어도 몇 %p밖에 안 올랐어요.' +
              (z6 && z0 ? ' · 🚀 폭 급반전이 최근 6개월 안(' + md(zl) + ')인 때는 아무 종목 묶음 ' + z0.d + '%(~2015 ' + z0.a + '% · 2016~ ' + z0.b + '%)' : '') + '</p></div>')); } }
        if (b && b.n){ rk.push(sx("p7b" + k, ln("🎒 " + pre + "추세 종목 5개 60일(지수 대비)", "", b.n + "번 · 지수 대비 " + sg(b.ex) + "p" + (b.ok ? " · ✅" : ""), b.win + "%", b.ok ? "up" : ""),
            '<div class="pb-fr"><p class="pb-f2">추세 업종의 정배열·고점 근처 종목 5개(업종당 2개까지)를 같은 비중으로 60거래일 들었을 때 지수를 이긴 비율 · 지수 200일선 아래 장</p>' +
            '<p class="pb-fc"><span>묶음 ' + b.win + '% · ' + sg(b.ex) + 'p</span><span class="dn">나쁜 10% ' + sg(b.bad10) + 'p</span><span>종목 하나씩 ' + b.one + '% · ' + sg(b.one_ex) + 'p</span></p>' +
            '<p class="pb-f2">' + (b.ok ? '✅ 묶음으로 담기 채택' : '채택 없음 — 참고만') + ' · 종목 하나를 골라 지수를 이길 확률은 어떤 조건으로도 50% 안팎이었어요</p></div>')); }
        if (many && rk.length) rows.push(sx("p7m" + k, ln(o.name, "", sm.join(" · "), "", ""), '<div class="pb-sxl">' + rk.join("") + '</div>')); else rows = rows.concat(rk); });
      if (!rows.length) return "";
      return grpH("🎯 이 시장의 솔직한 확률", at + " 검증 · 통과·미달 그대로 · 빨강 = 기준 통과 · 과거 빈도일 뿐 보장 아님") + '<div class="pb-sxl">' + rows.join("") + '</div>'; } catch(z) { return ""; } }
  function trendStkHtml(c, H, NB, sx, ln, grpH){
    var h = "";
    TMK.forEach(function(M){ if (M[3] !== c) return; var m = trM(M[0]); if (!m) return;
      var on = H.some(function(g){ return M[4].test(g.key); }), S = (m.stk || []).slice(0, 5), two = c === "cn" ? " · " + M[2] : "";
      var BL = trBL(M[0]); if (BL && (BL.stk || []).length) h += '<p class="pb-tb">🧠 두뇌 ' + e(String(BC.at).slice(11, 16)) + ' · 지금 흐름 좋은 종목' + two + ' · <b>' + BL.stk.slice(0, 4).map(function(x){ return e(x); }).join(" · ") + '</b>' + (BL.sw || BL.w ? '<small>' + e(BL.sw || BL.w) + ' · 검증된 사는 신호 아님</small>' : '') + '</p>';
      if (!S.length){ h += '<p class="pb-fz">📈 추세 주도 종목' + two + ' · ' + (m.src === "heat" ? '다음 시세 계산(하루 두 번) 뒤부터 나와요' : '오늘 없음 <small>추세 업종에 정배열 + 1년 고점 근처인 큰 종목이 없어요 · 억지로 고르지 않아요</small>') + '</p>'; }
      else { h += grpH("📈 추세 주도 종목" + two, "추세 업종의 큰 종목 중 정배열(값 &gt; 50일선 &gt; 200일선) · 1년 고점 10% 안 · 석 달 " + e(m.ix || "지수") + "(" + sg(m.bx[1], 0) + ")보다 셈 · 오른쪽 = 석 달" + trPass(M[0]) + (on ? "" : " · 😴 쉬는 시장 · 참고만")) + trBkHtml(M[0], S.length) +
          '<div class="pb-sxl">' + S.map(function(x){ var cd = trCode(x.s);
            return sx("t" + x.s, ln(x.n + (x.lock ? " 🔒" : ""), cd + " · " + x.sec, x.hd > -0.05 ? '1년 <b class="up">최고가</b>' : '고점까지 <b>' + Math.abs(x.hd).toFixed(1) + '%</b>', sg(x.r3, 0), cl(x.r3)),
              '<div class="pb-fr' + (x.lock ? " lk" : "") + '"><p class="pb-f2">석 달 등락 · ' + e(x.sec) + '(' + (TST[x.st] || TST.W)[0] + ' 업종) · ' + md(m.day) + ' 종가</p><p class="pb-fc">' + (x.d != null ? '<span class="' + cl(x.d) + '">오늘 ' + sg(x.d) + '</span>' : '') + '<span class="' + cl(x.r1) + '">한 달 ' + sg(x.r1, 0) + '</span><span class="' + cl(x.r6) + '">여섯 달 ' + sg(x.r6, 0) + '</span><span>50일선 위 ' + sg(x.ext, 0) + '</span>' +
              (x.ext >= 50 ? '<span class="dn">⚠️ 50일선에서 50% 넘게 달아남</span>' : '') + (x.lock ? '<span class="lk">🔒 개인 매매 불가</span>' : '') + '</p>' + (x.ext >= 50 ? trFar(M[0]) : '') + '</div>'); }).join("") + '</div>'; NB[c] += S.length; }
      if ((m.lone || []).length) h += '<p class="pb-fz">🧍 업종은 추세가 아니어도 혼자 추세인 큰 종목 · ' + m.lone.map(function(x){ return e(x.n) + ' <small>' + e(trCode(x.s)) + '</small> 석 달 ' + sg(x.r3, 0); }).join(" · ") + '</p>'; });
    return h;
  }
  /* 🧪 추세 고르기 검증 — 서버 실험 k1222_trend 결과 파일(archive/mb/market/lab/k1222_trend.json)이 오면 그 숫자 그대로 · 오기 전엔 「돌리는 중」 한 줄 (합격 기준은 실험 전에 고정: 지수 200일선 아래 장에서 지금 순서보다 +0.5%p↑ · 앞·뒤 둘 다 + · 이긴 비율 50%↑ · 100번↑) */
  function trvHtml(fold){
    try { if (!TRL) return '<p class="pb-note">🧪 추세로 고르기의 과거 검증은 서버에서 돌리는 중이에요 — 결과가 나오기 전까지는 「검증된 규칙」이 아니라 사실 정리예요</p>';
      var okN = 0, tot = 0, body = '<div class="pb-fp"><small>2005년부터 · 5거래일마다 · 다음 날 종가에 사서 20거래일 뒤 · 그 나라 지수 대비 · 지수가 200일선 아래였던 장만(지금과 비슷) · 비용 0.3%</small>';
      [["us", "🇺🇸"], ["kr", "🇰🇷"]].forEach(function(M){ var o = TRL[M[0]]; if (!o || o.err || !o.state) return;
        var b = function(x){ return x && x.e20 && x.e20.bear && x.e20.bear.n ? x.e20.bear : null; }, T = b(o.state.T), N = b(o.state.N), Bn = b(o.state.B), W = b(o.state.W);
        var one = function(nm, x){ return x ? nm + ' ' + sg(x.ex) + 'p(' + x.n + '번 · 이긴 비율 ' + x.win + '%)' : ''; };
        body += '<small>' + M[1] + ' 업종 상태별 · ' + [one("추세", T), one("새 추세", N), one("한 달 반등", Bn), one("약함", W)].filter(Boolean).join(" · ") + '</small>';
        var sp = o.sector_pass || {}, sv = ((o.sector_vs_now || {}).e20 || {}).tr, sb = sv && sv.bear;
        if (sb){ tot++; if (sp.tr) okN++; body += '<small>' + M[1] + ' 업종 고르기 · 「추세 업종 3곳」은 「20일 센 순 3곳」보다 ' + sg(sb.diff) + 'p(' + sb.n + '번 중 ' + sb.better + '%가 나음) → ' + (sp.tr ? '✅ 합격' : '불합격 — 순서는 안 바꿈') + '</small>'; }
        var k = o.stock && o.stock.tr, kv = k && k.vs_now && k.vs_now.e20 && k.vs_now.e20.alhi, kb = kv && kv.bear;
        if (kb){ tot++; if (k.pass && k.pass.alhi) okN++; body += '<small>' + M[1] + ' 종목 고르기 · 「정배열 + 1년 고점 10% 안 · 석 달 순」은 「20일 많이 오른 순」보다 ' + sg(kb.diff) + 'p(' + kb.n + '번 중 ' + kb.better + '%가 나음) → ' + (k.pass && k.pass.alhi ? '✅ 합격' : '불합격 — 참고만') + '</small>'; }
        var BK = trBk(M[0] === "kr" ? "KR" : "US"); if (BK && BK.bk) body += '<small>' + M[1] + ' 🧺 묶음(60거래일) · 5개 묶음 ' + sg(BK.bk.ex) + 'p(' + BK.bk.n + '번 · 이긴 비율 ' + BK.bk.win + '% · 나쁜 10% ' + sg(BK.bk.bad10) + 'p)' + (BK.one ? ' vs 종목 하나씩 ' + sg(BK.one.ex) + 'p(' + BK.one.win + '% · ' + sg(BK.one.bad10) + 'p)' : '') + ' → ' + (BK.ok ? '✅ 묶음으로 담기 채택' : '채택 없음 — 참고만') + '</small>';
        var x = o.exit60, xh = x && x.hold && x.hold.bear, xs = x && x.stop50 && x.stop50.bear;
        if (xh && xs && xh.n) body += '<small>' + M[1] + ' 파는 법(60거래일) · 그냥 들고 가기 ' + sg(xh.ex) + 'p vs 50일선 아래 종가면 팔기 ' + sg(xs.ex) + 'p</small>'; });
      if (!tot) return "";
      return fold("x9", "🧪 추세로 고르기 검증", md(TRL.at) + " · " + tot + "개 중 " + okN + "개 합격", body + '<small>종목·업종 목록이 오늘 기준이라 없어진 회사가 빠져 있어요 · 순서끼리 비교만 · 과거 빈도일 뿐 · 매수 추천 아님</small></div>');
    } catch(z) { return ""; } }
  function funnelHtml(O){
    /* 😴 12/18 사용자 「쉬는 장이라고 쎈 업종이랑 쎈 종목들은 넣자」 — 쉬는 시장(주식 0%)도 ② 센 업종 ③ 센 종목을 보여 줌. 주식 몫·① 배분·고객 글은 그대로(담는 시장만) · 쉬는 곳엔 늘 「😴 쉬는 시장」 표시 */
    var H = O.held, RST = "😴 쉬는 시장(주식 0%) · 참고만";
    var n = H.length, rows = H.map(function(g, i){ var a = 100 / n * g.share / 100; return {g: g, a: a, c: FCOL[i % FCOL.length]}; }), inv = rows.reduce(function(s, r){ return s + r.a; }, 0), cash = 100 - inv, K = AMT / 100;
    var TX = ["[새 돈 " + won(AMT) + "이면 · " + (O.asof ? md(O.asof) + " 종가 판정" : "") + "]", "주식 " + won(inv * K) + "(" + n + "곳)" + (cash >= 0.5 ? " · 현금 대기 " + won(cash * K) : ""), ""];
    var h = '<div class="pb-fn"><div class="pb-fa" role="group" aria-label="금액 고르기">' + [100, 1000, 10000].map(function(v){ return '<button type="button" class="' + (AMT === v ? "on" : "") + '" data-pbamt="' + v + '">' + won(v) + '</button>'; }).join("") + '</div>' +
      (!n ? '<p class="pb-fh">새 돈 <b>' + won(AMT) + '</b>은 지금 모두 <b>현금</b>으로 기다려요 — 규칙상 주식을 담는 시장이 없어요</p>' : '<p class="pb-fh">새 돈 <b>' + won(AMT) + '</b>이면 <b class="up">' + won(inv * K) + '</b>은 주식 ' + n + '곳에' + (cash >= 0.5 ? ', <b>' + won(cash * K) + '</b>은 현금으로 기다려요' : ' 담아요') + '</p>') +
      '<div class="pb-fb" aria-hidden="true">' + rows.map(function(r){ return '<i style="width:' + r.a.toFixed(1) + '%;background:' + r.c + '"></i>'; }).join("") + (cash >= 0.5 ? '<i class="c" style="width:' + cash.toFixed(1) + '%"></i>' : '') + '</div>';
    var h0 = h.length;
    /* ① 시장 + ETF 이름표 */
    h += '<p class="pb-fs"><i>1</i><b>시장</b><small>검증된 규칙 그대로 — 주식을 담는 ' + n + '곳에 똑같이 나눈 뒤 × 그 시장 주식 몫' + (H.some(function(g){ return g.key === "sp500"; }) ? ' · 미국 = S&P500·나스닥100 한 묶음 규칙' : '') + '</small></p><div class="pb-mr">' +
      rows.map(function(r){ var E = ETF[r.g.key], nm = MK1[r.g.key] || r.g.name; TX.push("· " + nm + " " + won(r.a * K) + (E ? " — 예: " + E[0] : ""));
        return '<div><p class="pb-m1"><span><u style="background:' + r.c + '"></u><b>' + e(nm) + '</b> <small>주식 ' + r.g.share + '%</small></span><strong>' + won(r.a * K) + '</strong></p>' +
          (E ? '<p class="pb-m2">담는 예 · ' + e(E[0]) + ' <i>' + e(E[1]) + '</i>' + (E[2] ? ' <em>(' + e(E[2]) + ')</em>' : '') + '</p>' : '<p class="pb-m2">국내 상장 ETF 이름표 준비 중 — 지수 그대로</p>') + '</div>'; }).join("") +
      (cash >= 0.5 ? '<div class="c"><p class="pb-m1"><span><b>현금으로 기다림</b></span><strong>' + won(cash * K) + '</strong></p><p class="pb-m2">단기채·예금 · 다시 사는 선은 🏁 선까지 경주</p></div>' : '') + '</div>' +
      '<p class="pb-note">ⓘ ETF는 그 지수를 따르는 국내 상장 상품의 한 예(운용사 공시 기준) · 환율 영향 있음</p>';
    if (cash >= 0.5) TX.push("· 현금 대기 " + won(cash * K));
    var h1 = h.length;
    /* ② 업종 */
    var hP = H.some(function(g){ return g.key === "kospi"; }), hQ = H.some(function(g){ return g.key === "kosdaq"; }), hk = hP || hQ, hu = H.some(function(g){ return g.key === "sp500"; }), hj = H.some(function(g){ return g.key === "nikkei"; }), hc = H.some(function(g){ return /^(shanghai|shenzhen|star50|chinext)$/.test(g.key); }), hh = H.some(function(g){ return /^(hsi|hscei|hstech)$/.test(g.key); }), jp = [], cnS = [], hkS = [];
    var kr = [], us = [], sub = [], avoid = [], dim = false, fday = "", fsec = {}, fst = {}, topK = [];
    function card(x){
      return '<div class="pb-fr"><p class="pb-f1"><span>' + x.f + ' <b>' + e(x.n) + '</b>' + (x.sym ? ' <small class="tk">' + e(x.sym) + '</small>' : '') + '</span><strong class="' + cl(x.r20) + '">' + sg(x.r20) + '</strong></p>' +
        '<p class="pb-f2">20일 등락 · ' + e(x.sub) + '</p>' +
        (x.tr ? '<p class="pb-fv ' + x.tr[0] + '">' + e(x.tr[1]) + '</p>' : '') +
        (x.tag ? '<p class="pb-fv ' + x.tag[0] + '">' + e(x.tag[1]) + (x.pace ? ' · ' + e(x.pace) : '') + '</p>' : (x.pace ? '<p class="pb-fv">' + e(x.pace) + '</p>' : '')) +
        (x.fl ? '<p class="pb-fc3">' + x.fl.map(function(c){ return '<span class="' + (c.v > 0 ? "up" : c.v < 0 ? "dn" : "") + '"><small>' + c.t + '</small>' + eok(c.v) + '</span>'; }).join("") + '</p>' : '') +
        (x.st && x.st.length ? '<p class="pb-fk"><em>' + (x.stt || "대표") + '</em>' + x.st.map(function(s){ return '<span class="' + (s.on ? "" : "off") + '">' + e(s.n) + (s.r != null ? ' <i class="' + cl(Math.round(s.r)) + '">' + sg(s.r, 0) + '</i>' : '') + '</span>'; }).join("") + '</p>' : '') + '</div>';
    }
    try { if (SEC){
      if (FL && FL.secs){ (FL.stocks || []).forEach(function(x){ var k = krSecOf(x.c, x.sec); if (!k) return; (fst[k] = fst[k] || []).push(x);   // 🔋 업종 수급 = 그 업종 종목 순매수 합(flow_kr.py secs 와 같은 셈 · 2차전지 나눔 반영)
          var g = fsec[k] = fsec[k] || {n: k, f5: 0, i5: 0, i20: 0}; g.f5 += x.f5 || 0; g.i5 += x.i5 || 0; g.i20 += x.i20 || 0; }); fday = FL.day || ""; }
      var all = krSecs(), strong = all.filter(function(x){ return x.r5 > 0; }).sort(function(a, b){ return b.r20 - a.r20; });
      topK = strong.slice(0, 6).map(function(x){ return x.name; });
      strong.slice(0, 3).forEach(function(x){
        var f = fsec[x.name], st = (fst[x.name] || []).map(function(s){ return {n: s.n, r: s.r20, on: s.m === "Q" ? hQ : hP, mc: s.mc || 0}; }).sort(function(a, b){ return (b.on - a.on) || ((b.r == null ? -1e9 : b.r) - (a.r == null ? -1e9 : a.r)); }).slice(0, 3);   // 🔋 12/17 ② 대표 = 담는 시장 먼저, 그 안에서 20일 등락 센 순(전엔 시총 순이라 −7% 종목이 맨 앞)
        if (st.some(function(s){ return !s.on; })) dim = true;
        kr.push({f: "🇰🇷", n: x.name, tr: trTag(trOf("KR", x.name)), r20: x.r20, sub: "5일 " + sg(x.r5) + (x.adj ? " · 2차전지 나눠 다시 셈(시총 상위 300)" : ""), tag: flowTag(f), pace: x.r5 >= 3 && x.r5 >= x.r20 * 0.4 ? "🔥 이번 주 더 세짐" : x.r5 < 1 ? "이번 주는 쉬어감" : "",
          fl: f ? [{t: "외국인 5일", v: f.f5}, {t: "기관 5일", v: f.i5}, {t: "기관 20일", v: f.i20}] : null, st: st}); });
      ((SEC.compass.KR.strong) || []).slice(0, 2).forEach(function(x){ var ld = (x.lead || []).map(function(l){ var q = /\.KQ$/.test(l.s || ""), on = q ? hQ : hP; if (!on) dim = true; return {n: l.n, r: l.r5, on: on}; }).sort(function(a, b){ return b.on - a.on; }).slice(0, 3); sub.push({n: x.name, r5: x.r5, st: ld}); });
      all.slice().sort(function(a, b){ return a.r20 - b.r20; }).slice(0, 2).forEach(function(x){ var f = fsec[x.name]; avoid.push("🇰🇷 " + x.name + " " + sg(x.r20) + (f && f.f5 < 0 && f.i5 < 0 ? "(외국인·기관 둘 다 팖)" : "")); }); } } catch(z) {}
    try { if (SEC){ var rk = SEC.sectors_rank || [], R = SEC.rows || [];
      function urow(x, th){ var mb = ((x.members && x.members.us) || []).slice().sort(function(a, b){ return (b.r20 == null ? -1e9 : b.r20) - (a.r20 == null ? -1e9 : a.r20); }).slice(0, 3).map(function(m){ return {n: m.t, r: m.r20, on: true}; });
        return {f: th ? "🇺🇸 테마" : "🇺🇸", n: (x.name || x.sym), sym: x.sym, r20: x.r20, sub: "50일선 위" + (x.rs20 != null ? " · S&P500보다 " + sg(x.rs20) + "p" : ""), tr: x.r60 == null ? null : x.r60 > 0 && x.rs60 > 0 ? ["t-ok", "📈 석 달도 " + sg(x.r60, 0) + " · S&P500보다 " + sg(x.rs60, 0) + "p" + (x.above200 ? " · 200일선 위" : "")] : ["t-mid", "🪃 한 달 반등 — 석 달은 " + sg(x.r60, 0) + (x.rs60 != null ? "(S&P500보다 " + sg(x.rs60, 0) + "p)" : "")], pace: x.rank_chg >= 5 ? "순위 " + x.rank_chg + "칸 ▲" : "", st: mb}; }
      R.filter(function(x){ return rk.indexOf(x.sym) >= 0 && x.above50 && x.r20 != null; }).sort(function(a, b){ return b.r20 - a.r20; }).slice(0, 2).forEach(function(x){ us.push(urow(x)); });
      R.filter(function(x){ return x.kind === "테마" && x.above50 && x.r20 != null && x.rs20 != null; }).sort(function(a, b){ return b.rs20 - a.rs20; }).slice(0, 2).forEach(function(x){ us.push(urow(x, 1)); });
      var wk = R.filter(function(x){ return rk.indexOf(x.sym) >= 0 && x.r20 != null; }).sort(function(a, b){ return a.r20 - b.r20; })[0]; if (wk) avoid.push("🇺🇸 " + (wk.name || wk.sym) + " " + sg(wk.r20)); } } catch(z) {}
    h += '<p class="pb-fs"><i>2</i><b>업종</b><small>📈 추세(석 달·여섯 달) 먼저 · 그 아래 최근 20일 가장 센 곳 · 쉬는 시장도 같이 · 순서는 사실(검증된 규칙 아님)' + (fday ? ' · 수급 = 순매수(' + md(fday) + '까지 · 시총 상위 300)' : '') + '</small></p>';
    try { h += trendSecHtml(H, sx, ln); } catch(z) {}
    try { if (SJ && dGap(today(), SJ.day) <= 5) (SJ.sectors || []).forEach(function(x){ jp.push({f: "🇯🇵", n: x.n, tr: trTag(trOf("JP", x.n)), r20: x.r20, sub: "5일 " + sg(x.r5) + " · 닛케이보다 " + sg(x.r20 - SJ.ix20) + "p · " + md(SJ.day) + " 종가", pace: x.r5 >= 3 && x.r5 >= x.r20 * 0.4 ? "🔥 이번 주 더 세짐" : x.r5 < 1 ? "이번 주는 쉬어감" : "", stt: "대표(5일)", st: (x.st || []).map(function(s){ return {n: s.n, r: s.r5, on: true}; })}); }); } catch(z) {}
    /* 🇨🇳🇭🇰 12/18 중국 본토·홍콩 센 업종 — strong_cn.py 가 걸러서 다시 셈(업종마다 시총 상위 10종목의 가운데값 · 이상한 값·이름 뺌) */
    function cnRow(o, f){ return !o || dGap(today(), o.day) > 5 ? [] : (o.sectors || []).map(function(x){ return {f: f, n: x.n, tr: trTag(trOf(f === "🇨🇳" ? "CN" : "HK", x.n)), r20: x.r20, sub: "5일 " + sg(x.r5) + " · 큰 종목 " + x.k + "개 중 " + x.up + "개 오름 · " + md(o.day) + " 종가", pace: x.r5 >= 3 && x.r5 >= x.r20 * 0.4 ? "🔥 이번 주 더 세짐" : x.r5 < 1 ? "이번 주는 쉬어감" : "", st: (x.st || []).map(function(s){ return {n: s.n, r: s.r20, on: true}; })}; }); }
    try { if (SC){ cnS = cnRow(SC.CN, "🇨🇳"); hkS = cnRow(SC.HK, "🇭🇰"); } } catch(z) {}
    if (kr.length || us.length || jp.length || cnS.length || hkS.length){
      if (kr.length) h += '<p class="pb-fg">🇰🇷 한국 — 센 업종 3' + (hk ? '' : ' <small>' + RST + '</small>') + '</p><div class="pb-fx">' + kr.map(card).join("") + '</div>';
      if (sub.length) h += fold("x1", "🔎 이번 주 가장 뜨거운 세부 업종", sub.map(function(x){ return x.n + " " + sg(x.r5, 0); }).join(" · "), '<div class="pb-fsb">' + sub.map(function(x){ return '<p><span>' + e(x.n) + ' <strong class="' + cl(x.r5) + '">5일 ' + sg(x.r5) + '</strong></span><span class="pb-fk">' + x.st.map(function(s){ return '<span class="' + (s.on ? "" : "off") + '">' + e(s.n) + (s.r != null ? ' <i class="' + cl(Math.round(s.r)) + '">' + sg(s.r, 0) + '</i>' : '') + '</span>'; }).join("") + '</span></p>'; }).join("") + '</div>');
      [["x7", cnS, "🇨🇳 중국 본토", hc, "CN"], ["x8", hkS, "🇭🇰 홍콩", hh, "HK"]].forEach(function(g){ var o = SC && SC[g[4]];
        if (g[1].length) h += fold(g[0], (g[3] ? "" : "😴 ") + g[2] + " — 센 업종 " + g[1].length, g[1].map(function(x){ return x.n; }).join(" · "), '<p class="pb-note">' + (g[3] ? '' : RST + ' · ') + '업종마다 시총 큰 종목들의 가운데값(한 종목에 안 흔들리게)</p><div class="pb-fx">' + g[1].map(card).join("") + '</div>');
        else if (o && dGap(today(), o.day) <= 5) h += '<p class="pb-note">' + g[2] + ' — 5일·20일 모두 오른 업종이 오늘은 없어요(' + md(o.day) + ' 종가)</p>'; });
      if (us.length) h += fold("x2", (hu ? "" : "😴 ") + "🇺🇸 미국 — 50일선 위 업종·테마 " + us.length, us.map(function(x){ return x.n; }).join(" · "), (hu ? "" : '<p class="pb-note">' + RST + '</p>') + '<div class="pb-fx">' + us.map(card).join("") + '</div>', !kr.length);
      if (jp.length) h += fold("x6", (hj ? "" : "😴 ") + "🇯🇵 일본 — 센 업종 " + jp.length, jp.map(function(x){ return x.n; }).join(" · "), (hj ? "" : '<p class="pb-note">' + RST + '</p>') + '<div class="pb-fx">' + jp.map(card).join("") + '</div>');
      if (avoid.length) h += '<p class="pb-fav"><b>🚫 지금 가장 약한 곳</b> ' + e(avoid.join(" · ")) + '</p>';
      if (dim) h += '<p class="pb-note">흐린 이름 = 지금 규칙상 쉬는 시장(' + (hP ? "코스닥" : "코스피") + ') 종목 · 종목 옆 % = 대표는 20일, 세부 업종은 5일 등락</p>';
      var txs = (hk ? kr : []).concat(hc ? cnS : [], hh ? hkS : [], hu ? us : [], hj ? jp : []); if (txs.length) TX.push("", "[센 업종 · 20일]"); txs.forEach(function(x){ TX.push("· " + x.f.replace(" 테마", "") + " " + x.n + " " + sg(x.r20) + (x.tag ? " (" + x.tag[1].replace(/^\S+\s/, "") + ")" : "")); });
    } else h += '<p class="pb-note">업종 자료를 받는 중이에요 — 지수 그대로</p>';
    var oth = H.filter(function(g){ return !/^(kospi|kosdaq|sp500|nikkei)$/.test(g.key); });
    if ((kr.length || us.length) && oth.length && !SC) h += '<p class="pb-note">' + e(oth.map(function(g){ return MK1[g.key] || g.name; }).join(" · ")) + ' — 업종 자료가 없어 위 ① ETF로 지수 그대로 담아요</p>';
    var h2 = h.length;
    /* ③ 종목 — 🧹 12/16 사용자 「오늘이 좀 길어 보이지 않니? 깔끔화」 → 「다 진행해」: 나라 탭(🇰🇷 🇺🇸 🇨🇳 🇯🇵 — 한 번에 한 나라) · 종목은 한 줄(누르면 그 자리에서 펼침) · 안내문은 맨 아래 한 번
       고르는 기준·숫자는 그대로(☕ 컵 · 🧲 한국 수급 · 🇺🇸 센 업종·🐋 큰손 · 🇨🇳 크는데 바닥권 · 🪃 바닥 반등) */
    var PC = window.__pickCups ? __pickCups() : null, cupAll = PC ? PC.list.filter(function(x){ return !x.fail && x.share != null && x.share > 0; }) : [], gone = PC ? PC.list.filter(function(x){ return x.fail && x.share != null && x.share > 0; }) : [];
    if (!PC && window.__pickLoad && Date.now() - PKT > 15000){ PKT = Date.now(); try { __pickLoad().then(function(){ setTimeout(paintHome, 60); }); } catch(z) {} }
    var bm = PC && PC.perf && PC.perf.stats && PC.perf.stats.by_mkt, CX = PC && PC.perf ? cupX(PC.perf) : {};
    var heldC = {}; H.forEach(function(g){ CO3.forEach(function(c){ if (CT3[c].k.test(g.key)) heldC[c] = 1; }); });
    var fc = CO3.indexOf(OPN.fc) >= 0 ? OPN.fc : (CO3.filter(function(c){ return heldC[c]; })[0] || "kr");
    var B = {kr: "", us: "", cn: "", jp: ""}, NB = {kr: 0, us: 0, cn: 0, jp: 0};
    function cOf(key){ for (var i = 0; i < CO3.length; i++) if (CT3[CO3[i]].k.test(key)) return CO3[i]; return null; }
    function sx(id, line, full){ return '<details class="pb-sx" data-sx="' + e(id) + '"' + (SXO[id] ? " open" : "") + '><summary>' + line + '<i aria-hidden="true">▾</i></summary><div class="pb-sxb">' + full + '</div></details>'; }
    function ln(nm, tk, mt, big, bc){ return '<span class="sx-n"><b>' + e(nm) + '</b>' + (tk || mt ? '<small>' + (tk ? '<em>' + e(tk) + '</em>' : '') + (mt ? '<span class="sm' + (tk ? ' dv' : '') + '">' + mt + '</span>' : '') + '</small>' : '') + '</span><strong class="' + (bc || "") + '">' + big + '</strong>'; }
    function grpH(t, s){ return '<p class="pb-fg">' + t + (s ? ' <small>' + s + '</small>' : '') + '</p>'; }
    function cupRow(x){
      var usx = x.key === "sp500", nm = String(x.name || "").replace(/\s+-\s+.*$/, "").replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Company|Ltd\.?|plc|Holdings?|Group)\b.*$/i, "").replace(/\s+(Common|Class [A-Z]|Ordinary|American Depositary).*$/i, "");
      var pk = PFM[x.key], pv = bm && pk && bm[pk] && bm[pk].r20, weak = pv && pv.n >= 10 && pv.win != null && pv.win < 30;
      return '<p class="pb-st"><span><b>' + e(nm) + '</b>' + (usx ? '<small class="tk">' + e(x.code) + '</small>' : '<small class="tk">' + e(String(x.code).replace(/\.(KS|KQ|T|HK|SS|SZ)$/, "")) + ' · ' + e(MK1[x.key] || "") + '</small>') + '</span>' +
        '<em>' + (x.ath ? "★ 사상최고가 " : "") + '돌파 ' + md(x.brkday) + (x.dist != null ? ' · 기준가 ' + sg(x.dist) + (x.liveAt ? ' (' + e(x.liveAt) + ')' : '') : '') + '</em>' +
        (weak ? '<small class="pb-stop">⚠️ ' + PFN[pk] + ' 컵 신호는 요즘 ' + pv.n + '번 중 이익 ' + Math.round(pv.win) + '%뿐 — 아주 작게, 아니면 건너뛰기</small>' : '') +
        (x.pivot ? '<small class="pb-stop">🛑 ' + n0(x.pivot) + '(기준가) 아래 종가면 돌파 실패로 정리' + (x.dist != null && x.dist >= 0 && x.dist < 2 ? ' · ⚠️ 지금 ' + x.dist.toFixed(1) + '%만 남음' : '') + '</small>' : '') + '</p>'; }
    // ☕ 컵 — 나라별로 나눠 그 탭에
    CO3.forEach(function(c){
      var L = cupAll.filter(function(x){ return cOf(x.key) === c; }).slice(0, 3), G = gone.filter(function(x){ return cOf(x.key) === c; });
      if (!heldC[c]) return;
      if (!PC){ B[c] += '<p class="pb-fz">☕ 컵 돌파 · 자료 받는 중</p>'; return; }
      if (!L.length) B[c] += '<p class="pb-fz">☕ 컵 차트 돌파 · 오늘 없음 <small>· 억지로 고르지 않아요</small></p>';
      else { B[c] += grpH("☕ 컵 차트 돌파", "👀 눈여겨볼 종목과 같은 후보") + '<div class="pb-fl">' + L.map(cupRow).join("") + '</div>'; NB[c] += L.length; }
      if (G.length) B[c] += '<p class="pb-fz">❌ 돌파 실패로 뺌 · ' + e(G.map(function(x){ return String(x.name || x.code).replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Company|Ltd\.?|plc).*$/i, ""); }).join(" · ")) + '</p>';
    });
    // 🧲 한국 — 센 업종에서 외국인·기관이 함께 산 종목
    try { if (FL && FL.stocks && topK.length){
      var mgA = FL.stocks.filter(function(s){ return topK.indexOf(krSecOf(s.c, s.sec)) >= 0 && s.f5 > 0 && s.i5 > 0 && s.r20 > 0; }).sort(function(a, b){ return (b.f5 + b.i5) - (a.f5 + a.i5); }), onM = function(s){ return s.m === "Q" ? hQ : hP; },
        mg = mgA.filter(onM).slice(0, 3), mr = mgA.filter(function(s){ return !onM(s); }).slice(0, 3), sk = FLG && FLG.stock;
      var krow = function(s){ var mk = s.m === "Q" ? "코스닥" : "코스피";
          return sx("k" + s.c, ln(s.n, s.c + " · " + mk, '외·기 5일 <b class="up">' + eok(s.f5 + s.i5) + '</b>', sg(s.r20), cl(s.r20)),
            '<div class="pb-fr"><p class="pb-f2">20일 등락 · ' + e(krSecOf(s.c, s.sec)) + ' · 5일 ' + sg(s.r5) + '</p><p class="pb-fc"><span class="up">외국인 5일 ' + eok(s.f5) + '</span><span class="up">기관 5일 ' + eok(s.i5) + '</span></p></div>'); };
      /* 🔝 12/20 사용자 「네 추천대로」 — 센 업종에서 1년 고점 5% 안(20일 + · 지수보다 셈 · 20일 많이 오른 순 3) · 검증 k1220_pickrank 통과 · funnel_log.py picks_hi 와 같은 기준 · 고점 값(hd)이 없으면 칸을 안 그림 */
      try { var IX2 = FL.ix20 || {}, hiA = FL.stocks.filter(function(s){ return s.hd != null && s.hd >= -5 && topK.indexOf(krSecOf(s.c, s.sec)) >= 0 && s.r20 > 0 && (IX2[s.m] == null || s.r20 > IX2[s.m]); }).sort(function(a, b){ return b.r20 - a.r20; });
        if (FL.stocks.some(function(s){ return s.hd != null; })){
          var hg = hiA.filter(onM).slice(0, 3), hr = hiA.filter(function(s){ return !onM(s); }).slice(0, 3), sh2 = FLG && FLG.hi;
          var hrow = function(s){ var mk = s.m === "Q" ? "코스닥" : "코스피";
            return sx("h" + s.c, ln(s.n, s.c + " · " + mk, s.hd > -0.05 ? '1년 <b class="up">최고가</b>' : '고점까지 <b>' + Math.abs(s.hd).toFixed(1) + '%</b>', sg(s.r20), cl(s.r20)),
              '<div class="pb-fr"><p class="pb-f2">20일 등락 · ' + e(krSecOf(s.c, s.sec)) + ' · 5일 ' + sg(s.r5) + '</p><p class="pb-fc"><span>1년 고점보다 ' + sg(s.hd) + '</span>' + (s.r20 >= 100 ? '<span class="dn">⚠️ 20일에 2배 넘게 오른 뒤</span>' : '') + (s.f5 != null ? '<span class="' + cl(s.f5) + '">외국인 5일 ' + eok(s.f5) + '</span>' : '') + (s.i5 != null ? '<span class="' + cl(s.i5) + '">기관 5일 ' + eok(s.i5) + '</span>' : '') + '</p></div>'); };
          if (hk){ B.kr += grpH("🔝 센 업종에서 1년 고점 근처 종목", "고점 5% 안 · 20일 오른 순 · 과거 검증 통과(지수보다 +1.9%p · 이긴 비율 50%) · " + (sh2 && sh2.n >= 10 ? "그림자 채점 20거래일 뒤 지수보다 " + sg(sh2.ex) + "p(" + sh2.win + "/" + sh2.n + ")" : "그림자 채점 쌓는 중"));
            B.kr += hg.length ? '<div class="pb-sxl">' + hg.map(hrow).join("") + '</div>' : '<p class="pb-fz">오늘은 조건에 맞는 종목이 없어요 <small>억지로 고르지 않아요</small></p>'; }
          if (hr.length) B.kr += grpH("😴 쉬는 " + (hP ? "코스닥" : hQ ? "코스피" : "한국 시장") + "에서 1년 고점 근처", "지금 규칙은 주식 0% · 참고만") + '<div class="pb-sxl">' + hr.map(hrow).join("") + '</div>';
          NB.kr += hg.length + hr.length; } } catch(z) {}
      if (hk) B.kr += grpH("🧲 센 업종에서 외국인·기관이 함께 산 종목", "참고만(수급 따라 사기는 10년 검증 불합격) · " + (sk && sk.n >= 10 ? "그림자 채점 20거래일 뒤 지수보다 " + sg(sk.ex) + "p(" + sk.win + "/" + sk.n + ")" : "그림자 채점 쌓는 중"));
      if (hk) B.kr += mg.length ? '<div class="pb-sxl">' + mg.map(krow).join("") + '</div>'
        : '<p class="pb-fz">오늘은 조건에 맞는 종목이 없어요 <small>센 업종 6곳 · 외국인·기관 5일 모두 순매수 · 20일 오름</small></p>';
      if (mr.length) B.kr += grpH("😴 쉬는 " + (hP ? "코스닥" : hQ ? "코스피" : "한국 시장") + "에서 센 종목", "지금 규칙은 주식 0% · 참고만 · 외국인·기관이 함께 산 것") + '<div class="pb-sxl">' + mr.map(krow).join("") + '</div>';
      NB.kr += mg.length + mr.length; } } catch(z) {}
    // 🇺🇸 미국 — 센 업종 대표 + 🐋 큰손 (20일 오르고 S&P500보다 센 것만 · funnel_log.py picks_us 와 같은 기준)
    try { if (SEC && SEC.rows){
      var spy = SEC.spy && SEC.spy.r20 != null ? SEC.spy.r20 : 0, UN = {}, seenU = {}, ua = [], ub = [];
      for (var uk in USNM) UN[uk] = USNM[uk];
      try { if (WH) WH.rank.forEach(function(x){ UN[x.s] = x.n; }); if (U){ (U.sectors || []).forEach(function(x){ (x.big || []).forEach(function(b){ UN[b.s] = UN[b.s] || b.n; }); }); (U.movers || []).concat(U.value || []).forEach(function(b){ UN[b.s] = UN[b.s] || b.n; }); } } catch(z) {}
      var rk2 = SEC.sectors_rank || [], R2 = SEC.rows, srcU = R2.filter(function(x){ return rk2.indexOf(x.sym) >= 0 && x.above50 && x.r20 != null; }).sort(function(a, b){ return b.r20 - a.r20; }).slice(0, 2)
        .concat(R2.filter(function(x){ return x.kind === "테마" && x.above50 && x.r20 != null && x.rs20 != null; }).sort(function(a, b){ return b.rs20 - a.rs20; }).slice(0, 2));
      srcU.forEach(function(x){ ((x.members && x.members.us) || []).forEach(function(m){ if (m.r20 == null || m.r20 <= 0 || m.r20 <= spy) return; var o = seenU[m.t]; if (o){ if (o.sec.indexOf(x.name) < 0) o.sec += "·" + x.name; return; } o = seenU[m.t] = {t: m.t, r20: m.r20, r5: m.r5, sec: x.name || x.sym}; ua.push(o); }); });
      ua.sort(function(a, b){ return b.r20 - a.r20; }); ua = ua.slice(0, 3); var inA = {}; ua.forEach(function(x){ inA[x.t] = 1; });
      if (WH) ub = WH.rank.filter(function(x){ return x.r20 != null && x.r20 > 0 && x.r20 > spy && !inA[x.s]; }).slice(0, 3).map(function(x){ var m = /고래\s*(\d+)곳/.exec((x.why || []).join(" ")); return {t: x.s, n: x.n, r20: x.r20, wh: m ? +m[1] : null, tot: x.tot}; });
      function urow(x){ var nm = x.n || UN[x.t] || x.t;
        return sx("u" + x.t, ln(nm, nm !== x.t ? x.t : "", x.wh ? '🐋 ' + x.wh + '곳' : 'S&amp;P보다 <b class="up">' + sg(x.r20 - spy) + 'p</b>', sg(x.r20), cl(x.r20)),
          '<div class="pb-fr"><p class="pb-f2">20일 등락 · ' + (x.sec ? e(x.sec) + (x.r5 != null ? ' · 5일 ' + sg(x.r5) : '') : '큰손 점수 ' + Math.round(x.tot) + '점') + '</p><p class="pb-fc"><span class="up">S&amp;P500보다 ' + sg(x.r20 - spy) + 'p</span>' + (x.wh ? '<span>🐋 큰손 ' + x.wh + '곳 보유</span>' : '') + '</p></div>'); }
      var su = FLG && FLG.us, sut = su && su.n >= 10 ? "그림자 채점 20거래일 뒤 S&P500보다 " + sg(su.ex) + "p(" + su.win + "/" + su.n + ")" : "그림자 채점 쌓는 중";
      B.us += grpH("🇺🇸 센 업종 대표 종목", "20일 오르고 S&amp;P500(" + sg(spy) + ")보다 센 것" + (hu ? " · " + sut : ""));
      B.us += ua.length ? '<div class="pb-sxl">' + ua.map(urow).join("") + '</div>' : '<p class="pb-fz">오늘은 조건에 맞는 종목이 없어요</p>';
      if (WH){ B.us += grpH("🐋 큰손이 들고 있는 종목", "큰손 점수 순 · 같은 조건"); B.us += ub.length ? '<div class="pb-sxl">' + ub.map(urow).join("") + '</div>' : '<p class="pb-fz">오늘은 조건에 맞는 종목이 없어요</p>'; }
      NB.us += ua.length + ub.length; } } catch(z) {}
    // 🇨🇳 중국·홍콩 — 크는데 바닥권(cn_growth.py · 관심종목 사진 13장 목록 · 기준은 그 파일 머리글에 고정)
    try { if (heldC.cn){
      var cgo = CNG ? CNG.rows.filter(function(x){ return x.state === "go" && !x.dup; }) : [], cwt = CNG ? CNG.rows.filter(function(x){ return x.state === "wait" && !x.dup; }) : [], C = (CNG && CNG.crit) || {rev: 20, dd: -40, ma: 50};
      B.cn += '<p class="pb-fg" data-pbcn="1">🇨🇳 반도체·AI 인프라 — 크는데 바닥권 <small>' + (CNG ? '매출 +' + C.rev + '%↑ · 고점 ' + C.dd + '%↓ · ' + C.ma + '일 평균 위로 돌아섬 · ' + md(CNG.day) + ' 종가' : '자료 받는 중 — 하루 두 번 새로 계산') + '</small></p>';
      if (CNG){
        B.cn += '<p class="pb-fz">⚠️ 12/20 검증 · 값 조건(고점 −40%↓ + 50일선 위)만으론 20일 뒤 목록 평균보다 못했어요(399번 중 43%만 나음) · 참고만</p>';
        var crow = function(x){ var tags = (x.lock ? '<span class="lk">🔒 개인 매매 불가</span>' : '') + (x["new"] ? '<span>상장 1년 안 됨</span>' : '') + (x.a200 ? '<span>200일 평균 위</span>' : '');
          return sx("c" + x.code, ln(x.n + (x.lock ? " 🔒" : ""), x.code + " · " + x.mkt, '고점 <b class="dn">' + sg(x.dd, 0) + '</b>', '매출 ' + sg(x.rev, 0), "up"),
            '<div class="pb-fr' + (x.lock ? " lk" : "") + '"><p class="pb-f2">' + e(x.g) + ' · 최근 분기 매출, 1년 전보다(야후 집계)' + (x.ni != null ? ' · 순이익 ' + sg(x.ni, 0) : '') + '</p>' +
            '<p class="pb-fc"><span class="dn">고점보다 ' + sg(x.dd, 0) + '</span><span class="up">저점에서 ' + sg(x.up, 0) + '</span>' + (x.r20 != null ? '<span class="' + cl(x.r20) + '">20일 ' + sg(x.r20, 0) + '</span>' : '') + '</p>' +
            (tags ? '<p class="pb-ft">' + tags + '</p>' : '') + (x.pe ? '<p class="pb-f2">참고 · PER ' + Math.round(x.pe) + '배(판단엔 안 씀)</p>' : '') + '</div>'); };
        var buy = cgo.filter(function(x){ return !x.lock; }), lk = cgo.filter(function(x){ return x.lock; });
        B.cn += buy.length ? '<div class="pb-sxl">' + buy.slice(0, 6).map(crow).join("") + '</div>' : '<p class="pb-fz">살 수 있는 종목 중엔 오늘 조건에 맞는 게 없어요 <small>아래 「아직 내려가는 중」이 돌아서면 여기로</small></p>';
        if (buy.length > 6) B.cn += '<p class="pb-fz">그 밖에 ' + e(buy.slice(6, 16).map(function(x){ return x.n + " " + sg(x.rev, 0); }).join(" · ")) + (buy.length > 16 ? " 외 " + (buy.length - 16) + "개" : "") + '</p>';
        if (lk.length) B.cn += grpH("🔒 조건은 맞지만 한국 개인이 못 사는 종목", "과창판·창업판 — ① ETF로") + '<div class="pb-sxl">' + lk.slice(0, 3).map(crow).join("") + '</div>' + (lk.length > 3 ? '<p class="pb-fz">그 밖에 ' + e(lk.slice(3).map(function(x){ return x.n; }).join(" · ")) + '</p>' : '');
        if (cwt.length) B.cn += '<p class="pb-fz">🟡 크는데 아직 내려가는 중 ' + cwt.length + ' · ' + e(cwt.slice(0, 6).map(function(x){ return x.n + "(" + sg(x.dd, 0) + ")"; }).join(" · ")) + (cwt.length > 6 ? " 외 " + (cwt.length - 6) : "") + '</p>';
        var sh = CNG.shadow || {};
        B.cn += '<p class="pb-fz">관심종목 ' + CNG.n + '개에서 기계가 고름 · 상해·심천 종목은 후강퉁·선강퉁 대상인지 주문 화면에서 확인 · ' + (sh.n >= 5 ? '그림자 채점 20거래일 뒤 목록 평균보다 ' + sg(sh.ex) + 'p(' + sh.win + '/' + sh.n + ')' : '그림자 채점 ' + (sh.days || 1) + '일째') + '</p>';
        NB.cn += buy.length + lk.length; } } } catch(z) {}
    // 🇯🇵 일본 — 종목 칸은 아직 없음(컵 돌파 후보만)
    try { if (SJ && dGap(today(), SJ.day) <= 5 && (SJ.stocks || []).length){
      B.jp += grpH("🇯🇵 센 대형주", "20일 오르고 닛케이(" + sg(SJ.ix20) + ")보다 센 순 · 시총 상위 · " + md(SJ.day) + " 종가") + '<div class="pb-sxl">' + SJ.stocks.map(function(x){
        return sx("j" + x.s, ln(x.n, x.s.replace(/\.T$/, ""), '지수보다 <b class="up">' + sg(x.r20 - SJ.ix20) + 'p</b>', sg(x.r20), cl(x.r20)), '<div class="pb-fr"><p class="pb-f2">20일 등락 · ' + md(SJ.day) + ' 종가 · 이미 많이 오른 뒤라 되밀릴 수 있어요</p></div>'); }).join("") + '</div>';
      NB.jp += SJ.stocks.length; } } catch(z) {}
    if (heldC.jp && !NB.jp) B.jp += '<p class="pb-fz">일본 종목 자료를 받는 중이에요 — ① 시장의 ETF로 지수 그대로</p>';
    // 🪃 바닥 반등(검증 통과 시장만) — 나라별로
    try { var BT = window.__pickBottom ? __pickBottom() : null;
      if (BT && BT.state === "pass") CO3.forEach(function(c){ var bc = (BT.c || []).filter(function(x){ return x.share != null && x.share > 0 && cOf(x.key) === c; }).slice(0, 2); if (!bc.length) return;
        B[c] += grpH("🪃 크게 빠졌다 바닥에서 거래 터진 종목", "검증 통과 시장") + '<div class="pb-fl">' + bc.map(function(x){ return '<p class="pb-st"><span><b>' + e(String(x.name || "").replace(/,?\s+(Inc\.?|Corp\.?|S\.A\.|Common Stock).*$/i, "")) + '</b><small class="tk">' + e(String(x.code).replace(/\.(KS|KQ|T|HK|SS|SZ)$/, "")) + ' · ' + e(MK1[x.key] || "") + '</small></span><em>고점보다 ' + sg(x.dd) + (x.spike_day ? ' · ' + md(x.spike_day) + ' 거래 ' + (+x.spike_x).toFixed(1) + '배' : '') + '</em></p>'; }).join("") + '</div>'; NB[c] += bc.length; }); } catch(z) {}
    // 📈 12/22 추세 주도 종목 — 나라 탭 맨 위
    try { CO3.forEach(function(c){ B[c] = trendStkHtml(c, H, NB, sx, ln, grpH) + B[c]; }); } catch(z) {}
    // 🎯 12/24 이 시장의 솔직한 확률 — 나라 탭 맨 위(추세 주도 종목보다 위)
    try { CO3.forEach(function(c){ B[c] = p70Html(c, sx, ln, grpH) + B[c]; }); } catch(z) {}
    // 쉬는 나라 — 다시 사는 선까지
    CO3.forEach(function(c){ if (heldC[c]) return; var gs = grid().filter(function(g){ return CT3[c].k.test(g.key) && g.key !== "nasdaq"; });
      B[c] = '<p class="pb-f0">' + CT3[c].f + ' ' + CT3[c].n + ' — 지금 규칙상 쉬는 시장이에요<small>' + (gs.length ? e(gs.map(function(g){ return (MK1[g.key] || g.name) + (g.dist == null ? "" : g.dist <= 0.05 ? " 선 넘음 · 종가 확인 중" : " 다시 사는 선까지 " + g.dist.toFixed(1) + "%"); }).join(" · ")) + ' · ' : '') + (NB[c] ? '주식 몫은 0% 그대로 · 아래는 참고만' : '센 종목 자료를 받는 중이에요') + '</small></p>' + B[c]; });
    h += '<p class="pb-fs"><i>3</i><b>종목</b><small>나라를 고르면 그 나라만 · 쉬는 시장도 보여요 · 줄을 누르면 자세히 · 지수(ETF)가 먼저, 종목은 작게</small></p>';
    h += '<div class="pb-ct" role="tablist" aria-label="나라 고르기">' + CO3.map(function(c){ return '<button type="button" role="tab" aria-selected="' + (c === fc) + '" class="' + (c === fc ? "on" : "") + (heldC[c] || NB[c] ? "" : " off") + '" data-pbfc="' + c + '">' + CT3[c].f + ' ' + CT3[c].s + '<small>' + (heldC[c] ? (NB[c] || "–") : "쉼" + (NB[c] ? " · " + NB[c] : "")) + '</small></button>'; }).join("") + '</div>';
    h += '<div class="pb-cb">' + (B[fc] || '<p class="pb-fz">오늘은 이 나라에 보여 줄 종목이 없어요</p>') + '</div>';
    try { var seenP = {}, pr = [];
      if (bm) H.forEach(function(g){ var k = PFM[g.key], v = k && bm[k] && bm[k].r20; if (!k || seenP[k] || !v || !(v.n >= 10) || v.win == null) return; seenP[k] = 1; pr.push({k: k, n: v.n, w: v.win, a: v.avg, x: CX[k] && CX[k].n >= 10 ? CX[k] : null}); });
      if (pr.length) h += fold("x3", "📒 컵 신호 실제 성적", pr.map(function(x){ return PFN[x.k] + " 이익 " + Math.round(x.w) + "%" + (x.x ? "(지수보다 " + sg(x.x.ex) + "p)" : ""); }).join(" · "), '<div class="pb-fp"><small>' + (PC.perf.first ? md(PC.perf.first) + '부터 · ' : '') + '신호 20일 뒤 · 담는 시장만</small>' + pr.map(function(x){
          return '<p><span>' + PFN[x.k] + ' <small>' + x.n + '번</small></span><span class="pb-fpb"><i style="width:' + Math.max(2, Math.min(100, x.w)).toFixed(0) + '%"></i></span><strong>이익 ' + Math.round(x.w) + '%</strong><em class="' + cl(x.a) + '">평균 ' + sg(x.a) + '</em></p>' +
            (x.x ? '<p class="x"><span></span><span class="pb-fpx">같은 기간 지수보다 <b class="' + cl(x.x.ex) + '">' + sg(x.x.ex) + 'p</b> · ' + x.x.n + '번 중 ' + Math.round(x.x.win) + '%가 지수를 이김</span></p>' : ''); }).join("") +
          '<small>' + (pr.some(function(x){ return x.x && x.x.ex > 0; }) ? '→ 시장이 빠져 손실이 많았지만, 지수보다 덜 빠진 시장이 있어요(위 「지수보다」 줄). 이익 비율이 낮은 시장은 지수(ETF) 먼저' : '→ 이익 비율이 낮은 시장은 지수(ETF) 먼저, 종목은 작게') + ' · 지수 대비는 최근 40거래일 안 신호만(표본 작음)</small></div>'); } catch(z) {}
    /* 🎯 12/20 사용자 「저 종목 선정 진짜 잘 해야 한다」 — 고르는 순서 검증(서버 실험 k1220_pickrank · 2005~ · 20거래일 뒤 지수 대비 · 지수 200일선 아래였던 장) 결과를 한 줄로 · 규칙은 그대로 */
    h += fold("x7", "🎯 고르는 순서 검증", "12/20 · 미국 유지 · 한국 고점 근처 합격 · 중국 불합격", '<div class="pb-fp"><small>같은 후보에서 순서만 10가지로 바꿔 2005년부터 비교 · 지수가 200일선 아래였던 장 · 20거래일 뒤 지수 대비</small>' +
      '<small>🇺🇸 지금 순서(20일 많이 오른 순)가 가장 나았어요: 지수보다 +0.6%p(230번) · 그래도 지수를 이긴 건 49% — 우연 수준. 업종당 1개·달린 것 빼기는 더 나빴어요</small>' +
      '<small>🇰🇷 값으로만 보면 「1년 고점 5% 안」이 가장 나았어요: 지수보다 +1.9%p(309번 · 이긴 비율 50%) · 수급 순서는 과거 자료가 없어 못 견줌 · 🇰🇷 탭 「🔝 1년 고점 근처」 칸으로 넣었어요</small>' +
      '<small>🇨🇳 「고점 −40%↓ + 50일선 위」 값 조건은 목록 평균보다 −1.6%p(399번 중 43%만 나음) · 최근 2년 −10%p — 매출 조건은 과거 자료가 없어 못 봄</small>' +
      '<small>종목 목록이 오늘 기준이라 없어진 회사가 빠져 있어요 · 과거 빈도일 뿐 · 매수 추천 아님</small></div>');
    h += '<p class="pb-note">ⓘ 종목은 모두 사실만 적은 것 — 검증된 사는 신호가 아니에요 · 지수(ETF)가 먼저, 종목은 작게</p>';
    var h3 = h.length;
    /* 🧺 장바구니 채점 (① 시장 탭에서만) */
    try { if (FLG && FLG.n){ var sc = FLG.score || {};
      h += '<div class="pb-fq"><b>🧺 이 배분대로 담았다면</b>' + (FLG.n >= 5 ? '<p><span>규칙 장바구니</span><strong class="' + cl(sc.rule) + '">' + sg(sc.rule) + '</strong></p><p><span>담는 시장 전부 주식</span><strong class="' + cl(sc.full) + '">' + sg(sc.full) + '</strong></p><p><span>12곳 똑같이 그냥 보유</span><strong class="' + cl(sc.all) + '">' + sg(sc.all) + '</strong></p><small>' + md(FLG.first) + '부터 ' + FLG.n + '일 · 지수 종가 기준 어림(현금 이자·세금·환율 뺌)</small>'
        : '<small>' + md(FLG.first) + '부터 날마다 적고 있어요 · ' + FLG.n + '일째 — 5일이 쌓이면 「규칙 장바구니 vs 그냥 보유」 성적이 여기 보여요</small>') + '</div>'; } } catch(z) {}
    var h4 = h.length;
    TX.push("", "※ 규칙대로 나눈 예시이며 매수 추천이 아닙니다. 투자 판단과 책임은 본인에게 있습니다.");
    FTXT = TX.join("\n");
    h += '<button type="button" class="pb-fsend" data-pbfs="1">📋 이 배분 고객에게 보내기 <small>시장·ETF 예·업종까지 · 종목은 빼고 복사</small></button>';
    /* 🧹 12/16 깔끔화 — 단계 탭: ① 시장 ② 업종 ③ 종목 중 하나만 그림(나머지는 만들어 두기만 · 복사 글은 전부) */
    var st = OPN.fs === 2 || OPN.fs === 3 ? OPN.fs : 1, nS = 0; for (var ck in NB) nS += NB[ck] || 0;
    var stp = '<div class="pb-stp" role="tablist" aria-label="단계 고르기">' + [[1, "① 시장", n + "곳"], [2, "② 업종", ""], [3, "③ 종목", nS ? nS + "개" : ""]].map(function(t){ return '<button type="button" role="tab" aria-selected="' + (st === t[0]) + '" class="' + (st === t[0] ? "on" : "") + '" data-pbstep="' + t[0] + '">' + t[1] + (t[2] ? '<small>' + t[2] + '</small>' : '') + '</button>'; }).join("") + '</div>';
    var body = bcHtml(st === 1 ? "mkt" : st === 2 ? "sec" : "stk") + (st === 1 ? h.slice(h0, h1) + h.slice(h3, h4) : st === 2 ? h.slice(h1, h2) : h.slice(h2, h3));
    return h.slice(0, h0).replace('<div class="pb-fn">', '<div class="pb-fn tb">') + stp + '<div class="pb-stb">' + body + '</div>' + h.slice(h4) + '<p class="pb-note">규칙대로 나눈 예시 · 고객 성향·기간에 맞춰 조절 · 매수 추천 아님</p></div>';
  }
  function ladderHtml(){
    var L = PB && PB.ladder; if (!L || !L.rows || !L.rows.length) return '<div class="pb-fn"><p class="pb-note">순서 자료를 받는 중이에요</p></div>';
    var cur = {}; grid().forEach(function(g){ cur[g.key] = g.share; });
    var bt = L.bt || {}, pass = !!bt.pass, mx = Math.max.apply(null, L.rows.map(function(x){ return Math.abs(x.score); })) || 1;
    var h = '<div class="pb-fn"><p class="pb-fs"><i>🪜</i><b>13곳 최근 힘 순서</b><small>(3·6·12개월 수익률) ÷ 3 · ' + md(L.rows[0].asof) + ' 종가</small></p>' + L.rows.map(function(x){
      var s = cur[x.k], w = Math.max(3, Math.abs(x.score) / mx * 100);
      return '<p class="pb-ld"><em>' + x.rank + '</em><b>' + e(String(NM[x.k] || x.k).replace(/\(.*\)$/, "")) + '</b><span class="pb-lb"><i class="' + (x.score >= 0 ? "up" : "dn") + '" style="width:' + w.toFixed(0) + '%"></i></span><strong class="' + cl(x.score) + '">' + sg(x.score, 0) + '</strong><small>' + (s == null ? "" : s > 0 ? "담는 " + s + "%" : "쉬는 중") + '</small></p>'; }).join("");
    var sm = bt.sim, h1 = bt.half1, h2 = bt.half2, al = bt.all;
    h += pass ? '<p class="pb-lv ok">✅ 검증 통과 — 지금과 닮은 장에서 규칙상 담는 시장 중 위부터 담으면 똑같이 담기보다 달마다 평균 ' + (sm ? sg(sm.ex, 2) : "") + 'p 나았어요</p>'
      : '<p class="pb-lv">⚠️ 순서대로 사라는 뜻이 아니에요 — 「위부터 담기」는 지금과 닮은 장(여러 시장이 크게 빠진 때) 검증에서 불합격' + (sm ? ': 달마다 ' + sg(sm.ex, 2) + 'p(기준 +0.5%p)' : '') + (h2 ? ' · 2008년 뒤엔 ' + sg(h2.ex, 2) + 'p' : '') + (al ? ' · 평소엔 ' + sg(al.ex, 2) + 'p 나았음' : '') + '. 크게 빠진 장에선 센 곳보다 많이 빠진 곳이 더 튀는 일이 많았어요. 그래서 새 돈은 위 🔻처럼 담는 시장에 똑같이.</p>';
    return h + '</div>';
  }

  /* ───────────── 🏠 오늘 세 칸 그리기 ───────────── */
  var QP = [], TR = [];
  /* 🧊 12/16 11차 ⑤ ⭐ 관심종목이 돌아오게 — 담은 종목이 하루 ±5% 넘게 움직인 날에만 맨 위 한 줄(이유 = 그 종목 최근 뉴스 제목 · 없으면 수급) · 평소엔 아무것도 안 보임 */
  function wlHtml(){
    try { var W = (window.store && store.wl) || {}, Q = WLV && WLV.q; if (!Q) return "";
      var fst = {}; ((FL && FL.stocks) || []).forEach(function(x){ fst[x.c] = x; });
      var mv = Object.keys(W).map(function(k){ var c = String(k).replace(/\.(KS|KQ)$/, "").toUpperCase(), q = Q[c]; if (!q || q.chg == null || Math.abs(q.chg) < 5) return null;
        if (q.t && (Date.now() + 9 * 3600e3 - new Date(String(q.t).replace(" ", "T") + ":00Z").getTime()) > 30 * 3600e3) return null;
        return {k: k, c: c, n: (W[k] && W[k].n) || c, r: q.chg, nw: (q.news || [])[0], f: fst[c]}; }).filter(Boolean).sort(function(a, b){ return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 2);
      if (!mv.length) return "";
      return '<div class="pb-c pb-wl" data-cz="done" data-xc="1"><span class="pb-hd"><b>⭐ 내 관심종목이 크게 움직였어요</b><span>하루 ±5% 넘게</span></span>' + mv.map(function(x){
        var why = x.nw ? e(x.nw.t) : (x.f && x.f.f5 != null ? "관련 뉴스 없음 — 외국인 5일 " + eok(x.f.f5) + " · 기관 " + eok(x.f.i5) : "관련 뉴스 없음 — 업종·수급 영향일 수 있어요");
        return '<button type="button" class="pb-wr" data-mnop="' + e(x.k) + '"><span><b>' + e(x.n) + '</b> <strong class="' + cl(x.r) + '">' + sg(x.r) + '</strong></span><small>' + why + '</small></button>'; }).join("") +
        '<p class="pb-note">뉴스 제목은 이유를 다 말해 주진 않아요 · 누르면 종목 화면</p></div>'; } catch(z) { return ""; }
  }
  function homeHtml(){
    var h = wlHtml() + ordHtml(), V = voices(), O = oddAll(); QP = qPick(); TR = trig();
    /* 🧱 12/11 냉정 분석 10차 C15 「첫 화면 4칸」 — 12/1~12/11 누른 횟수: 주문서(새 돈 21·힘 순서 17) · 질문 TOP 3(15+) ≫ 딱 하나 다른 것 2 · 두 목소리 0(대부분 날 「규칙만」)
       → 덜 쓰인 두 칸은 한 줄로 접음(누르면 그대로 펼쳐짐 · 지운 것 없음). 두 목소리는 🟢 같은 쪽·🟠 엇갈림이 있는 날엔 저절로 펼쳐져 나옴 */
    var low = "";
    var vNews = V && V.rows.some(function(r){ return r.st !== "rule"; });
    if (V) low += '<details class="pb-fold"' + (vNews ? " open" : "") + '><summary><b>🤝 두 목소리</b><span>' + e(V.sum) + '</span><i>▾</i></summary><div class="pb-v"><div class="pb-hd"><b>🤝 두 목소리</b><span>' + e(V.sum) + '</span></div>' + V.rows.map(function(r){
      return '<p class="pb-vr"><b>' + e(r.name) + '</b><span>길게: 규칙 ' + e(r.rule) + '</span><span>짧게: ' + e(r.stxt) + '</span><em class="pb-' + r.st + '">' + VI[r.st] + '</em></p>'; }).join("") + '</div></details>';
    if (O && O.length){ var o = O[0], top = o.tail <= 5, af = oddAfter(o);
      low += '<details class="pb-fold"><summary><b>🔦 오늘 딱 하나 다른 것</b><span>' + e(oddHead(o)) + '</span><i>▾</i></summary><button type="button" class="pb-c pb-odd" data-pbgo="mkt"><span class="pb-hd"><b>🔦 오늘 딱 하나 다른 것</b><span>' + (top ? (o.m === "hi" || o.m === "lo" ? "1년 중 드문 자리" : "1년 중 드문 움직임") : "오늘은 크게 튀는 곳 없음") + (o.asof !== today() ? " · " + (grp(o.k) === "us" ? "미국 " : "") + md(o.asof) + " 종가" : o.live ? " · 실시간" : "") + '</span></span>' +
        '<span class="pb-big ' + cl(o.x) + '">' + (o.x > 0 ? "📈 " : "📉 ") + e(oddHead(o)) + '</span><span class="pb-s">' + e(oddSub(o)) + '</span>' + (af ? '<span class="pb-s pb-af">' + e(af) + '</span>' : '') +
        (O.length > 1 ? '<span class="pb-nx">다음으로 드문 것: ' + O.slice(1).map(function(x){ return e(NM[x.k] + " " + (typeof x.m === "number" ? mTxt(x) + " " + xTxt(x) : mTxt(x)) + " (" + (x.x > 0 ? "상승" : "하락") + " 큰 쪽 " + (x.tail < 1 ? x.tail.toFixed(1) : Math.round(x.tail)) + "%" + (x.fresh === false && x.run > 1 ? " · " + x.run + "일째" : "") + ")"); }).join(" · ") + '</span>' : '') + '</button></details>'; }
    /* 🧹 12/16 ⑥ 처음엔 한 줄(질문 제목만) — 누르면 그 자리에서 3개가 열림 · 질문 글은 접혀도 화면 안에 있음(⏱ 본 뒤 띠가 읽음) · 연 상태는 그날만 */
    if (QP.length){ var qo = !!OPN.q;
      h += '<div class="pb-c pb-q' + (qo ? " on" : "") + '"><button type="button" class="pb-qh" data-pbopen="q" aria-expanded="' + qo + '"><b>☎️ 오늘 고객이 물을 질문 ' + QP.length + '</b><span>' + e(QP.map(function(x){ return x.q; }).join(" · ")) + '</span><i aria-hidden="true">' + (qo ? "▴" : "▾") + '</i></button><div class="pb-qb"' + (qo ? "" : " hidden") + '>' + QP.map(function(x, i){
      return '<button type="button" class="pb-qr" data-pbq="' + i + '"><i>' + (i + 1) + '</i><span><b>' + e(x.q) + '</b><small>' + (x.why ? "왜 오늘: " + e(x.why) : "") + '</small></span><em>›</em></button>'; }).join("") + '</div></div>'; }
    if (TR.length){ TR.sort(function(a, b){ return Math.abs(b.chg) - Math.abs(a.chg); });
      h += '<button type="button" class="pb-c pb-ev" data-pbev="1"><span class="pb-hd"><b>📨 오늘 같은 날 고객 한 장</b><span>이름만 넣고 보내요</span></span><span class="pb-big ' + cl(TR[0].chg) + '">' + TR.map(function(t){ return e(NM[t.k] + " " + sg(t.chg)) + (t.d !== today() ? '<small> (' + md(t.d) + ')</small>' : ''); }).join(" · ") + '</span><span class="pb-s">큰 움직임이 나온 날 — 규칙·숫자는 이 화면과 같아요</span></button>'; }
    h += low;
    /* 🧊 12/16 11차 ⑨ 만든 사람용 메모 줄(🧱 첫 화면은 4칸까지 …)은 화면에서 뺌 — 약속은 그대로 */
    return h;
  }
  var HLAST = "";
  function paintHome(){
    var box = D.getElementById("sayhero"); if (!box || cur() !== "home") return;
    var head = box.querySelector(".say-head"); if (!head) return;
    var el = box.querySelector(".pb3");
    var h = homeHtml(); if (!h){ if (el) el.remove(); return; }
    if (!el){ el = D.createElement("div"); el.className = "pb3"; el.setAttribute("data-noemo", "1"); }
    // 🩹 12/16 사용자 「여기서 밑으로 스크롤 안 된다」 — ⏱ 본 뒤 띠(ux1216 #seen-strip)도 「한 문장 바로 아래」 자리를 원해서 둘이 0.2초마다 서로 자리를 뺏음
    //   → 5,000px 짜리 이 칸이 1초에 5번 빠졌다 다시 붙어 아이폰 손가락 스크롤이 끊겼음. 띠가 있으면 띠 바로 아래가 내 자리(움직이지 않음)
    var anc = head.nextElementSibling && head.nextElementSibling.id === "seen-strip" ? head.nextElementSibling : head;
    if (el.previousElementSibling !== anc && el !== anc) anc.parentNode.insertBefore(el, anc.nextSibling);
    if (el.__h !== h){
      // 🩹 12/16 다시 그릴 때(자료 도착·2분마다) 위쪽 칸 높이가 바뀌면 보던 자리가 튀었음 → 화면 맨 위 근처의 칸 제목을 기억했다가 같은 자리로
      var ak = null, at = 0;
      try { if (window.scrollY > 200){ var cs = el.querySelectorAll("[data-pbopen], .pb-fs, .pb-fg, .pb-fr .pb-f1"); for (var i = 0; i < cs.length; i++){ var r = cs[i].getBoundingClientRect(); if (r.bottom > 60){ ak = (cs[i].getAttribute("data-pbopen") ? "o:" + cs[i].getAttribute("data-pbopen") : "t:" + cs[i].textContent.slice(0, 40)); at = r.top; break; } } } } catch(x) {}
      el.innerHTML = h; el.__h = h;
      if (ak){ try { var cs2 = el.querySelectorAll("[data-pbopen], .pb-fs, .pb-fg, .pb-fr .pb-f1"); for (var j = 0; j < cs2.length; j++){ var k2 = cs2[j].getAttribute("data-pbopen") ? "o:" + cs2[j].getAttribute("data-pbopen") : "t:" + cs2[j].textContent.slice(0, 40); if (k2 === ak){ var d2 = cs2[j].getBoundingClientRect().top - at; if (Math.abs(d2) > 2) window.scrollTo(0, window.scrollY + d2); break; } } } catch(x) {} }
    }
  }

  /* ───────────── 🌐 시황 ───────────── */
  var LEN = (function(){ try { return localStorage.getItem("pb_len") || "s"; } catch(x) { return "s"; } })();
  function chainHtml(){
    if (!U || !U.sectors || !K || !K.sectors) return "";
    var KS = {}; K.sectors.forEach(function(s){ KS[s.k] = s; });
    var C = (PB && PB.chain) || {};
    var L = U.sectors.filter(function(s){ return s.n >= 5 && KS[s.k] && Math.abs(s.r) >= 1; }).sort(function(a, b){ return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 3);
    if (!L.length) return "";
    var kd = K.date === today() ? "오늘" : md(K.date);
    return '<section class="card pb-ch"><div class="pb-hd"><b>⛓ 밤사이 미국 → ' + kd + ' 한국</b><span>미국 ' + md(U.sess) + ' 장 · 크게 움직인 업종 ' + L.length + '개</span></div>' + L.map(function(s){
      var k = KS[s.k], st = C[s.k], bk = s.r <= -3 ? "d3" : s.r <= -1.5 ? "d15" : s.r >= 3 ? "u3" : s.r >= 1.5 ? "u15" : "", r = st && bk ? st[bk] : null;
      var follow = k.r != null ? ((k.r > 0) === (s.r > 0) ? "따라갔어요" : "거꾸로 갔어요") : "";
      var ub = (s.big || []).slice().sort(function(a, b){ return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 2).map(function(x){ return x.n + " " + sg(x.r); }).join(" · ");
      var kb = (k.big || []).slice(0, 2).map(function(x){ return x.n + " " + sg(x.r); }).join(" · ");
      return '<div class="pb-chr"><div class="pb-chb us"><small>🇺🇸 ' + e(s.name) + '</small><b class="' + cl(s.r) + '">' + sg(s.r) + '</b><span>' + e(ub) + '</span></div><i class="pb-ar" aria-hidden="true">→</i>' +
        '<div class="pb-chb kr"><small>🇰🇷 ' + e(k.name) + ' · ' + kd + '</small><b class="' + cl(k.r) + '">' + sg(k.r) + '</b><span>' + e(kb) + '</span></div>' +
        '<p class="pb-chn">' + (follow ? '<em class="' + ((k.r > 0) === (s.r > 0) ? "pb-same" : "pb-split") + '">' + follow + '</em> ' : '') +
        (r && r.n ? '과거 코스피가 「' + (RGT[st.rg] || "") + '」이던 때 미국 ' + e(st.us) + '가 이만큼 ' + (s.r > 0 ? "오른" : "내린") + ' 다음 날, ' + e(st.kr_name || "한국 ETF") + '(' + e(st.kr) + ')는 ' + r.n + '번 중 ' + Math.round(r.same * r.n / 100) + '번 같은 쪽 (평균 ' + sg(r.avg, 2) + ')' + (r.n < 10 ? ' · 사례 적음' : '')
          : '한국 ETF 과거 기록은 아직 없어요 — 업종 등락만') + '</p></div>'; }).join("") +
      '<p class="pb-note">업종 묶음은 같은 이름표(앱 시세) · 과거 비율은 지금과 같은 꼴 장만 셈 · 앞날 보장 아님</p></section>';
  }
  function calHtml(){
    var E = PB && PB.events; if (!E) return "";
    var L = E.list || [], O = E.other || [];
    if (!L.length && !O.length) return "";
    var keys = ["kospi", "kosdaq", "sp500", "nasdaq"];
    var rows = L.map(function(x){
      var st = (E.stat || {})[x.kind] || {}, ks = keys.filter(function(k){ return st[k]; });
      Object.keys(st).filter(function(k){ return keys.indexOf(k) < 0; }).sort(function(a, b){ return Math.abs(st[b].avg1) - Math.abs(st[a].avg1); }).slice(0, 2).forEach(function(k){ ks.push(k); });
      var h = '<div class="pb-cal"><p class="pb-calh"><b>' + md(x.d) + '(' + wd(x.d) + ')</b> ' + e(x.t) + ' <small>' + e(x.kst || "") + '</small></p>';
      if (ks.length) h += '<div class="pb-calg">' + ks.map(function(k){ var s = st[k];
        return '<span><small>' + e(NM[k]) + ' · ' + e(RGT[s.rg] || "") + '</small><b class="' + (s.up1 >= 55 ? "up" : s.up1 <= 45 ? "dn" : "") + '">다음 날 ' + s.up1 + '% 올랐음</b><em>평균 ' + sg(s.avg1, 2) + ' · 5일 ' + sg(s.avg5, 1) + ' · ' + s.n + '번</em></span>'; }).join("") + '</div>';
      else h += '<p class="pb-note">지금과 같은 꼴이던 때 사례가 없어요</p>';
      return h + '</div>'; }).join("");
    var oth = O.length ? '<div class="pb-oth">' + O.map(function(x){ return '<span><b>' + md(x.d) + '(' + wd(x.d) + ')</b> ' + e(x.t) + (x.tm ? ' <small>' + e(x.tm) + '</small>' : '') + '</span>'; }).join("") + '</div>' : '';
    return '<section class="card pb-cl"><div class="pb-hd"><b>📅 이번 주 지뢰·기회 달력</b><span>그날 전후, 지금과 같은 꼴이던 때 성적</span></div>' + rows +
      (oth ? '<p class="pb-sub">그 밖의 큰 일정 <small>과거 성적 자료 없음</small></p>' + oth : '') +
      '<p class="pb-note">FOMC 날짜는 연준 공고 · 만기는 달력 규칙(미국 셋째 금요일 · 한국 둘째 목요일) · 「꼴」 = 1년 고점 대비 낙폭 구간 · 앞날 보장 아님</p></section>';
  }
  function mirrorHtml(R){
    var G = (R && R.yesterday_grades) || [], me = ((R && R.outside_today) || []).filter(function(x){ return x.name === "나"; })[0];
    if (!G.length && !me) return "";
    var n = {ok: 0, no: 0, hold: 0}; G.forEach(function(g){ if (n[g.cls] != null) n[g.cls]++; });
    var first = G.filter(function(g){ return g.cls !== "hold"; })[0];
    return '<details class="pb-mi"><summary><b>🪞 어제 한 말 → 결과</b><span>' + (n.ok ? '<i class="ok">✓' + n.ok + '</i>' : '') + (n.no ? '<i class="no">✗' + n.no + '</i>' : '') + (n.hold ? '<i class="hold">보류' + n.hold + '</i>' : '') + '</span>' +
      '<small>' + e(me ? strip(me.today) : first ? strip(first.title).slice(0, 60) + " → " + first.mark : "") + '</small></summary>' +
      G.map(function(g){ return '<p class="pb-mir"><i class="' + e(g.cls) + '">' + e(g.mark) + '</i><span><b>' + e(strip(g.title).replace(/^예고\s*/, "")) + '</b><small>' + e(strip(g.text)) + '</small></span></p>'; }).join("") + '</details>';
  }
  function lenHtml(R){
    var S3 = (R && R.summary && R.summary.three_lines) || [], dl = R && R.summary && R.summary.decision_line;
    var tabs = [["s", "30초", "세 줄"], ["m", "3분", "카드 5장"], ["f", "30분", "풀버전"]];
    var h = '<div class="pb-len" role="tablist">' + tabs.map(function(t){ return '<button type="button" role="tab" aria-selected="' + (LEN === t[0]) + '" class="' + (LEN === t[0] ? "on" : "") + '" data-pblen="' + t[0] + '"><b>' + t[1] + '</b><small>' + t[2] + '</small></button>'; }).join("") + '</div>';
    if (LEN === "s" && (S3.length || dl)) h += '<div class="pb-30">' + S3.slice(0, 3).map(function(l, i){ return '<p><i>' + (i + 1) + '</i><span>' + e(strip(l)) + '</span></p>'; }).join("") + (dl ? '<p class="pb-dl"><i>✔</i><span>' + e(strip(dl)) + '</span></p>' : '') + '</div>';
    if (LEN === "m" && !D.getElementById("mo19") && R) h += '<div class="pb-30">' + [R.kick && R.kick.title, R.leaders && R.leaders.title, R.decision && R.decision.badges && R.decision.badges[0], R.story && R.story.lead, R.schedule && R.schedule[0] && (R.schedule[0].when + " " + R.schedule[0].what + " → " + R.schedule[0].then)].filter(Boolean).slice(0, 5).map(function(l, i){ return '<p><i>' + (i + 1) + '</i><span>' + e(strip(l)) + '</span></p>'; }).join("") + '</div>';
    return h;
  }
  function paintMarket(){
    var mh = D.getElementById("mhead"), lv = D.getElementById("live");
    D.documentElement.setAttribute("data-pbl", LEN);
    if (!mh || !lv) return;
    loadReport().then(function(R){
      if (cur() !== "market") return;
      var mh2 = D.getElementById("mhead"), lv2 = D.getElementById("live"); if (!mh2 || !lv2) return;
      var top = D.getElementById("pbm");
      if (!top){ top = D.createElement("section"); top.id = "pbm"; top.className = "card pb-m no-clp"; top.setAttribute("data-noemo", "1"); top.setAttribute("data-cz", "done"); top.setAttribute("data-xc", "1"); /* 세 길이 단추는 접지 않음 · 사슬·달력 카드는 11/05 규칙대로 접힘 */ }
      if (top.previousElementSibling !== mh2){ var n2 = Date.now(); MV = MV.filter(function(t){ return n2 - t < 2000; }); if (MV.length < 3 || !top.parentNode){ MV.push(n2); mh2.parentNode.insertBefore(top, mh2.nextSibling); } }
      var h = mirrorHtml(R) + lenHtml(R); if (top.__h !== h){ top.innerHTML = h; top.__h = h; }
      var bot = D.getElementById("pbm2");
      var h2 = chainHtml() + calHtml();
      if (!h2){ if (bot) bot.remove(); return; }
      if (!bot){ bot = D.createElement("div"); bot.id = "pbm2"; bot.setAttribute("data-noemo", "1"); }
      /* 🩹 12/7 「카드 튐」 — 아침 카드 5장(#mo19 · ux1119)도 #live 바로 위를 차지해서 둘이 번갈아 옮겨 다녔음(옮길 때마다 넘긴 카드가 1번으로·높이 출렁)
         → 카드 5장이 #live 위에 있으면 그 위에 붙음 · 자리다툼 막이(2초에 3번 넘게 옮기면 멈춤) */
      var tgt = lv2.previousElementSibling && lv2.previousElementSibling.id === "mo19" ? lv2.previousElementSibling : lv2;
      if (bot.nextElementSibling !== tgt && bot !== tgt.previousElementSibling){
        var now = Date.now(); MV = MV.filter(function(t){ return now - t < 2000; });
        if (MV.length < 3 || !bot.parentNode){ MV.push(now); tgt.parentNode.insertBefore(bot, tgt); }
      }
      if (bot.__h !== h2){ bot.innerHTML = h2; bot.__h = h2; }
    });
  }

  /* ───────────── 📨 ⑫ 오늘 같은 날 고객 한 장 (onepage.js 그림 틀 그대로) ───────────── */
  function evScreen(){
    var S = sayNow(), E = window.__ezE || null, T = trig(); if (!S || !T.length) return Promise.resolve(null);
    T.sort(function(a, b){ return Math.abs(b.chg) - Math.abs(a.chg); });
    var t0 = T[0], mood = t0.chg >= 0 ? "up" : "dn";   // onepage.js moodOf·cOf 와 같은 말(up·dn)
    var rows = S.markets.map(function(m){ return {n: m.name, v: m.share_txt, s: m.cond || ""}; });
    if (S.us) rows.push({n: "미국", v: S.us.share_txt, s: S.us.cond || ""});
    var O = ODD || oddAll() || [], o = O.filter(function(x){ return x.k === t0.k; })[0] || O[0];
    var qs = qPick().map(function(x){ var a = strip(x.a).split("—")[0].split(/\.\s/)[0]; return {n: "Q. " + x.q, s: a.slice(0, 90) + (a.length > 90 ? "…" : "")}; });
    var ev = ((PB && PB.events && PB.events.list) || []).map(function(x){ return md(x.d) + "(" + wd(x.d) + ") " + x.t; });
    return Promise.resolve({kind: "screen", scene: "city_" + mood, mood: mood, title: "오늘 같은 날 — 시장 한 장", sub: md(today()) + " · " + T.map(function(t){ return NM[t.k] + " " + sg(t.chg) + (t.d !== today() ? "(" + md(t.d) + ")" : ""); }).join(" · "),
      hero: {l: (t0.chg >= 0 ? "📈 " : "📉 ") + NM[t0.k], v: sg(t0.chg), c: mood, s: o ? oddSub(o) : ""},
      stats: T.slice(1, 3).map(function(t){ return {l: NM[t.k], v: sg(t.chg), c: t.chg >= 0 ? "up" : "dn"}; }),
      blocks: [["note", E ? {h: "🗣 오늘 한 문장", t: E.h1 + ". " + E.h2 + ".", tone: "info", max: 4} : null],
        ["note", o && oddAfter(o) ? {h: "🔦 과거엔 이런 날 뒤", t: oddAfter(o) + ".", tone: "dark", max: 3} : null],
        ["list", {title: "📏 규칙상 지금 주식 몫 · 바뀌는 조건", items: rows, rank: false, wrap2: true}],
        ["list", qs.length ? {title: "☎️ 많이 물으실 것", items: qs, rank: false, wrap2: true} : null],
        ["note", ev.length ? {h: "📅 이번 주 볼 것", t: ev.join(" · "), max: 2} : null]],
      note: "종가 기준 규칙 판정 · 과거 기록이며 앞날 보장 아님 · 매수·매도 추천 아님"});
  }
  function sendEv(){
    var O = window.__onepage; if (!O) return;
    O.screens.pbev = evScreen;
    if (O.sendScreen) O.sendScreen("pbev", "오늘 같은 날 고객 한 장");
    else if (O.go) O.go(null);
  }

  /* ───────────── 🩹 선 숫자 맞추기 ───────────── */
  var FIX = {n: 0, last: [], map: {}}; window.__lineFix = FIX;
  var MKRE = /(코스피|코스닥|S&P500|S&P|에스앤피)/g, LNRE = /(20|50|200)일선\s*\(?\s*([0-9][0-9,]*(?:\.[0-9]+)?)/g;
  function mkKey(s){ return /코스피/.test(s) ? "kospi" : /코스닥/.test(s) ? "kosdaq" : "sp500"; }
  function fmt(v, orig){ var dp = (orig.split(".")[1] || "").length; var s = v.toFixed(dp); if (orig.indexOf(",") >= 0 || (v >= 1000 && orig.indexOf(".") < 0 && orig.length > 4)) { var p = s.split("."); p[0] = (+p[0]).toLocaleString("en-US"); s = p.join("."); } return s; }
  function fixText(t, F){
    var done = [];
    if (t.indexOf("일선") < 0 && !Object.keys(FIX.map).some(function(k){ return t.indexOf(k) >= 0; })) return t;
    t = t.replace(LNRE, function(all, n, num, off){
      var before = t.slice(Math.max(0, off - 60), off), mm = null, m; MKRE.lastIndex = 0;
      while ((m = MKRE.exec(before))) mm = m[1];
      if (!mm) return all;
      var f = F[mkKey(mm)], v = f && f["m" + n]; if (!v) return all;
      var o = +num.replace(/,/g, ""); if (!o) return all;
      var r = Math.abs(o / v - 1); if (r < 0.0005 || r > 0.03) return all;
      var nv = fmt(v, num); if (nv === num) return all;
      FIX.n++; FIX.last.unshift(mm + " " + n + "일선 " + num + "→" + nv); FIX.last = FIX.last.slice(0, 10);
      if (num.replace(/[^0-9]/g, "").length >= 4) FIX.map[num] = [num, nv, o, v];   // 다른 글(같은 화면)에서 같은 옛 숫자를 다시 쓴 곳도 맞추게
      done.push([num, nv, o, v]);
      return all.replace(num, nv);
    });
    // 🩹 12/10 자가 업그레이드: 선 숫자만 바뀌고 옆 거리(%)·같은 숫자 다시 쓴 곳은 옛 선 그대로였음
    //   「50일선 5,573까지 +4.7% 남아」(옛 5,603 기준) · 「코스닥 … 744.6까지 +1.5%」 → 같은 글 안에서 함께 맞춤
    //   거리는 글이 쓴 기준 값(옛 선 ÷ (1+옛 %))을 그대로 두고 새 선까지로 다시 셈 — 기준 값을 지어내지 않음
    Object.keys(FIX.map).forEach(function(k){ if (t.indexOf(k) >= 0 && !done.some(function(d){ return d[0] === k; })) done.push(FIX.map[k]); });
    done.forEach(function(d){
      var esc = d[0].replace(/[.]/g, "\\.");
      t = t.replace(new RegExp("(^|[^0-9,.])" + esc + "(?![0-9])", "g"), function(a, pre){ return pre + d[1]; });
      var nesc = d[1].replace(/[.]/g, "\\.");
      t = t.replace(new RegExp("(" + nesc + "[^%0-9]{0,12}?(?:까지|에서)\\s*)([+−-]?)(\\d+(?:\\.\\d+)?)%", "g"), function(a, head, sg, pc){
        var p0 = (sg === "−" || sg === "-" ? -1 : 1) * parseFloat(pc) / 100;
        if (!(p0 > -0.5 && p0 < 0.5)) return a;
        var base = d[2] / (1 + p0), p1 = (d[3] / base - 1) * 100;
        var dp = (pc.split(".")[1] || "").length || 1, out = Math.abs(p1).toFixed(dp);
        var sign = p1 < 0 ? (sg === "-" ? "-" : "−") : (sg ? "+" : "");
        return head + sign + out + "%";
      });
    });
    return t;
  }
  var FQ = 0;
  function fixAll(){
    FQ = 0; var S = sayNow(); if (!S || !S.facts) return;
    var F = S.facts, root = D.getElementById("main"), roots = [root, D.getElementById("qasheet"), D.getElementById("opready")].filter(Boolean);
    roots.forEach(function(r){
      var w = D.createTreeWalker(r, NodeFilter.SHOW_TEXT, {acceptNode: function(n){ var v = n.nodeValue; return v.indexOf("일선") >= 0 || Object.keys(FIX.map).some(function(k){ return v.indexOf(k) >= 0; }) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; }}), n, L = [];
      while ((n = w.nextNode())) L.push(n);
      L.forEach(function(n){ var p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName)) return; var t = fixText(n.nodeValue, F); if (t !== n.nodeValue) n.nodeValue = t; });
    });
  }
  window.__pbFixText = function(t){ var S = sayNow(); return S && S.facts ? fixText(String(t || ""), S.facts) : t; };   // 복사·그림 한 장 글에도 쓸 수 있게

  /* ───────────── 돌리기 ───────────── */
  function paint(){
    try { if (cur() === "home") paintHome(); } catch(x) { console.warn("pb home", x); }
    try { if (cur() === "market") paintMarket(); else D.documentElement.removeAttribute("data-pbl"); } catch(x) { console.warn("pb market", x); }
    if (!FQ) FQ = setTimeout(function(){ try { fixAll(); } catch(x) { FQ = 0; } }, 400);
  }
  /* 🩹 12/16 손가락으로 내리는 중(또는 관성으로 미끄러지는 중)엔 5초마다·자료 도착 때 다시 그리기를 잠깐 미룸 — 그리는 순간 손 밑 칸이 바뀌면 아이폰이 스크롤을 멈춤 · 누른 단추는 바로 그림(이 길 안 탐) */
  var BZ = window.__uiBusy || (window.__uiBusy = (function(){ var n = 0, t = 0, o = {passive: true, capture: true};
    addEventListener("touchstart", function(ev){ n = ev.touches ? ev.touches.length : 1; t = Date.now(); }, o);
    ["touchend", "touchcancel"].forEach(function(k){ addEventListener(k, function(ev){ n = ev.touches ? ev.touches.length : 0; t = Date.now(); }, o); });
    ["scroll", "wheel"].forEach(function(k){ addEventListener(k, function(){ t = Date.now(); }, o); });
    return function(){ var a = Date.now() - t; return (n > 0 && a < 8000) || a < 900; }; })()), PQ = 0;
  function paintSoon(){ if (BZ()){ if (!PQ) PQ = setTimeout(function(){ PQ = 0; paintSoon(); }, 400); return; } paint(); }
  function tick(){ load().then(paintSoon); }
  D.addEventListener("click", function(ev){
    if (!ev.target.closest) return;
    var q = ev.target.closest("[data-pbq]"); if (q){ ev.stopPropagation(); var qb = q.querySelector("b"), x = QP[+q.dataset.pbq]; if (x) openQ(qb ? qb.textContent : x.q); return; }   // 화면에 보이는 말(쉬운 말로 바뀐 뒤)로 찾음
    var v = ev.target.closest("[data-pbev]"); if (v){ ev.stopPropagation(); sendEv(); return; }
    var g = ev.target.closest("[data-pbgo]"); if (g){ ev.stopPropagation(); try { (window.go || function(){})(g.dataset.pbgo); window.scrollTo(0, 0); } catch(x) {} return; }
    // 🩹 12/7 「힘 순서가 작동을 안 함」: 🔻 새 돈이면이 열린 채 🪜를 누르면 긴 칸 아래(화면 밖)에 열려 안 보였음 → 둘 중 하나만 열리는 탭
    var op = ev.target.closest("[data-pbopen]"); if (op){ ev.stopPropagation(); var k = op.dataset.pbopen, nv = !OPN[k]; if (k === "f" || k === "l"){ OPN.f = false; OPN.l = false; } OPN[k] = nv; try { localStorage.setItem("pb_open", JSON.stringify(OPN)); } catch(x) {} paintHome(); return; }
    var fs = ev.target.closest("[data-pbfs]"); if (fs){ ev.stopPropagation(); (navigator.clipboard ? navigator.clipboard.writeText(FTXT) : Promise.reject()).then(function(){ try { (window.toast || function(){})("📋 복사했어요 — 카톡에 붙여 넣으세요"); } catch(x) {} }, function(){ try { if (navigator.share) navigator.share({text: FTXT}); else (window.toast || function(){})("복사가 막혀 있어요 — 화면을 길게 눌러 복사해 주세요"); } catch(x) {} }); return; }
    var sp = ev.target.closest("[data-pbstep]"); if (sp){ ev.stopPropagation(); OPN.fs = +sp.dataset.pbstep || 1; try { localStorage.setItem("pb_open", JSON.stringify(OPN)); } catch(x) {} paintHome(); var tb = D.querySelector(".pb-stp"); if (tb && tb.getBoundingClientRect().top < 60) tb.scrollIntoView({block: "start"}), window.scrollBy(0, -70); return; }
    var fcb = ev.target.closest("[data-pbfc]"); if (fcb){ ev.stopPropagation(); OPN.fc = fcb.dataset.pbfc; try { localStorage.setItem("pb_open", JSON.stringify(OPN)); } catch(x) {} paintHome(); var ct = D.querySelector(".pb-ct"); if (ct && ct.getBoundingClientRect().top < 60) ct.scrollIntoView({block: "start"}), window.scrollBy(0, -70); return; }
    var am = ev.target.closest("[data-pbamt]"); if (am){ ev.stopPropagation(); AMT = +am.dataset.pbamt || 100; try { localStorage.setItem("pb_amt", String(AMT)); } catch(x) {} paintHome(); return; }
    var l = ev.target.closest("[data-pblen]"); if (l){ ev.stopPropagation(); LEN = l.dataset.pblen; try { localStorage.setItem("pb_len", LEN); } catch(x) {}
      var t = D.getElementById("pbm"); if (t) t.__h = ""; paintMarket();
      if (LEN === "f"){ var lv = D.getElementById("live"); if (lv) setTimeout(function(){ lv.scrollIntoView({block: "start", behavior: "smooth"}); }, 80); }
      if (LEN === "m"){ var mo = D.getElementById("mo19"); if (mo) setTimeout(function(){ mo.scrollIntoView({block: "nearest", behavior: "smooth"}); }, 80); }
      return; }
  });
  function start(){
    tick(); setInterval(tick, 5000);
    try { var mq = 0; new MutationObserver(function(){ if (!mq) mq = setTimeout(function(){ mq = 0; paintSoon(); }, 150); }).observe(D.getElementById("main") || D.body, {childList: true, subtree: true}); } catch(x) {}
    try { var bq = 0; new MutationObserver(function(m){ if (m.some(function(r){ return [].some.call(r.addedNodes, function(n){ return n.id === "qasheet" || n.id === "opready"; }); })){ if (!bq) bq = setTimeout(function(){ bq = 0; fixAll(); }, 500); } }).observe(D.body, {childList: true}); } catch(x) {}
    addEventListener("hashchange", function(){ setTimeout(tick, 80); });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();

  var st = D.createElement("style"); st.textContent =
    /* 📌 ⑤ 오늘 첫 화면 자리 고정 — 위·한 문장·(두 목소리·다른 것·질문)·100만원·보내기 */
    "html[data-hp=today] #sayhero>.say-top{order:0}html[data-hp=today] #sayhero>.say-head{order:1}html[data-hp=today] #sayhero>.pb3{order:2}html[data-hp=today] #sayhero>.ez-mix{order:3}html[data-hp=today] #sayhero>.say-cta{order:4}" +
    "html[data-hp=mkt] #sayhero>.pb3,html[data-hp=stk] #sayhero>.pb3{display:none!important}" +
    ".pb3{display:flex;flex-direction:column;gap:8px;min-width:0}" +
    ".pb3 .pb-hd,.pb-m .pb-hd,#pbm2 .pb-hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 4px}.pb-hd b{font-size:15px;font-weight:900}.pb-hd span{font-size:12px;color:var(--sub);min-width:0}" +
    ".pb-v,.pb-c{display:block;width:100%;box-sizing:border-box;text-align:left;font:inherit;color:var(--text);background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:11px 13px;min-width:0}" +
    "button.pb-c{cursor:pointer}button.pb-c:active{transform:scale(.99)}" +
    ".pb-vr{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;margin:0;padding:6px 0;border-top:1px solid var(--line);font-size:13px;line-height:1.45}.pb-vr:first-of-type{border-top:0}.pb-vr>b{flex:0 0 auto;min-width:3.4em;font-size:14px;font-weight:900;white-space:nowrap}.pb-vr>span{color:var(--sub);min-width:0}.pb-vr>em{margin-left:auto;font-style:normal;font-weight:800;font-size:12.5px;white-space:nowrap}" +
    ".pb-same{color:#2b8a3e}.pb-split{color:#d9480f}.pb-rule{color:var(--sub)}" +
    ".pb-big{display:block;font-size:18px;font-weight:900;line-height:1.35;margin:2px 0 3px;word-break:keep-all}.pb-big small{font-size:12px;font-weight:600;color:var(--sub)}.pb-big.up{color:var(--up,#e03131)}.pb-big.dn{color:var(--down,#1971c2)}" +
    ".pb-s{display:block;font-size:13px;line-height:1.5;color:var(--text)}.pb-af{margin-top:4px;padding:6px 9px;border-radius:10px;background:var(--panel2);font-size:12.5px}.pb-nx{display:block;margin-top:6px;font-size:12px;color:var(--sub);line-height:1.45}" +
    ".pb-qr{display:flex;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:9px 0;cursor:pointer;min-height:48px}.pb-qr:first-of-type{border-top:0}" +
    ".pb-qr>i{flex:0 0 26px;height:26px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:900;font-size:13px;background:rgba(37,99,235,.12);color:var(--acc)}.pb-qr>span{flex:1;min-width:0}.pb-qr b{display:block;font-size:14.5px;font-weight:800;line-height:1.4}.pb-qr small{display:block;font-size:12px;color:var(--sub);margin-top:1px}.pb-qr>em{font-style:normal;color:var(--sub);font-size:18px}" +
    ".pb-ev{border:1.5px solid var(--acc)!important;background:rgba(37,99,235,.06)!important}" +
    ".pb-fold{margin:8px 0 0;border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:hidden}.pb-fold>summary{display:flex;align-items:baseline;gap:8px;padding:13px 14px;list-style:none;cursor:pointer;font-size:14px}.pb-fold>summary::-webkit-details-marker{display:none}.pb-fold>summary b{flex:none;font-weight:800;white-space:nowrap}.pb-fold>summary span{flex:1;min-width:0;color:var(--sub);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}.pb-fold>summary i{flex:none;font-style:normal;color:var(--dim);font-size:12px}.pb-fold[open]>summary i{transform:rotate(180deg)}.pb-fold>.pb-v,.pb-fold>.pb-c{margin:0;border:0;border-top:1px solid var(--line);border-radius:0}.pb-pin{margin:-2px 2px 0;font-size:11.5px;color:var(--sub)}" +
    ".pb-or{border:1.5px solid var(--text)!important}.pb-o0{margin:4px 0 6px;font-size:19px;font-weight:900;line-height:1.3}.pb-o0 small{display:block;font-size:12.5px;font-weight:600;color:var(--sub);margin-top:2px}" +
    ".pb-ol{display:flex;gap:8px;align-items:flex-start;margin:0;padding:7px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.55}.pb-ol>i{flex:0 0 auto;font-style:normal;font-weight:900;font-size:13px;white-space:nowrap}.pb-ol>span{min-width:0;word-break:keep-all}.pb-ol em{font-style:normal;font-weight:800;margin-left:4px}.pb-ol.up em{color:var(--up,#e03131)}.pb-ol.dn em{color:var(--down,#1971c2)}.pb-ol.up>span,.pb-ol.dn>span{font-size:15px;font-weight:700}.pb-ol.keep>span{color:var(--sub);font-size:12.5px}.pb-ol.keep b{color:var(--text)}" +
    ".pb-onx{margin:2px 0 0;padding-top:6px;border-top:1px dashed var(--line);font-size:12px;color:var(--sub);line-height:1.5}" +
    ".pb-tg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:9px}.pb-tg button{font:inherit;font-size:13.5px;font-weight:800;color:var(--text);background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:9px 6px;min-height:44px;cursor:pointer;line-height:1.3;word-break:keep-all;min-width:0}.pb-tg button.on{border:1.5px solid var(--acc);background:rgba(37,99,235,.10)}" +
    ".pb-fn{margin-top:8px;padding-top:4px}.pb-fs{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 7px;margin:10px 0 5px;font-size:14px}.pb-fs>i{flex:0 0 auto;width:20px;height:20px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11.5px;font-weight:900;background:var(--text);color:var(--bg,#fff)}.pb-fs>b{font-weight:900}.pb-fs>small{flex:1 1 100%;font-size:11.5px;color:var(--sub);line-height:1.4}" +
    ".pb-fm{display:grid;grid-template-columns:repeat(auto-fill,minmax(6.4em,1fr));gap:6px}.pb-fm span{background:var(--panel2);border-radius:11px;padding:6px 8px;min-width:0}.pb-fm span.c{background:none;border:1px dashed var(--line)}.pb-fm small{display:block;font-size:11px;color:var(--sub);line-height:1.3;word-break:keep-all}.pb-fm b{display:block;font-size:16px;font-weight:900;white-space:nowrap}" +
    ".pb-fl p{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;margin:0;padding:6px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.45}.pb-fl p:first-child{border-top:0}.pb-fl p>span{min-width:0}.pb-fl b{font-weight:800}.pb-fl small.tk{display:block;font-size:11px;color:var(--sub);font-weight:600}.pb-fl em{font-style:normal;font-size:12px;color:var(--sub);min-width:0;word-break:keep-all}.pb-stop{flex:1 1 100%;display:block;font-size:11.5px;color:#c2410c;line-height:1.4}" +
    ".pb-ld{display:grid;grid-template-columns:1.5em 5.3em minmax(0,1fr) 3.2em 5.3em;gap:5px;align-items:center;margin:0;padding:4px 0;font-size:13px}.pb-ld>em{font-style:normal;font-weight:900;color:var(--sub);text-align:right;white-space:nowrap;min-width:1.3em}.pb-ld>b{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pb-lb{height:8px;border-radius:99px;background:var(--panel2);overflow:hidden}.pb-lb i{display:block;height:100%;border-radius:99px}.pb-lb i.up{background:var(--up,#e03131)}.pb-lb i.dn{background:var(--down,#1971c2)}.pb-ld>strong{text-align:right;font-weight:900;white-space:nowrap}.pb-ld>strong.up{color:var(--up,#e03131)}.pb-ld>strong.dn{color:var(--down,#1971c2)}.pb-ld>small{font-size:11px;color:var(--sub);white-space:nowrap}" +
    ".pb-fn{container-type:inline-size}@container (max-width:330px){.pb-ld{grid-template-columns:1.5em 5.3em 0 3.2em minmax(0,1fr)!important}.pb-lb{visibility:hidden}.pb-fp p{grid-template-columns:minmax(0,1fr) 0 auto auto!important}.pb-fpb{visibility:hidden}.pb-fp p.x{grid-template-columns:0 minmax(0,1fr)!important}}" +
    ".pb-fa{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:4px 0 8px}.pb-fa button{font:inherit;font-size:13px;font-weight:800;color:var(--sub);background:none;border:1px solid var(--line);border-radius:999px;padding:6px 4px;min-height:36px;cursor:pointer;white-space:nowrap}.pb-fa button.on{color:var(--bg,#fff);background:var(--text);border-color:var(--text)}" +
    ".pb-fh{margin:0 0 8px;font-size:17px;font-weight:700;line-height:1.45;word-break:keep-all}.pb-fh b{font-weight:900;white-space:nowrap}.pb-fh b.up{color:var(--acc,#2563eb)}" +
    ".pb-fb{display:flex;height:14px;border-radius:99px;overflow:hidden;background:var(--panel2);gap:2px}.pb-fb i{display:block;height:100%}.pb-fb i.c{background:repeating-linear-gradient(135deg,var(--line) 0 4px,transparent 4px 8px)}" +
    ".pb-fm small em{display:block;font-style:normal;white-space:nowrap}.pb-fm small u{display:inline-block;width:8px;height:8px;border-radius:99px;margin-right:4px;text-decoration:none;vertical-align:1px}" +
    ".pb-fx{display:grid;gap:7px}.pb-fr{background:var(--panel2);border-radius:12px;padding:9px 11px;min-width:0}.pb-fr p{margin:0}.pb-f1{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:15px;line-height:1.35}.pb-f1>span{min-width:0;word-break:keep-all}.pb-f1 b{font-weight:900}.pb-f1 small.tk{font-size:11.5px;color:var(--sub);font-weight:700;display:inline-block;white-space:nowrap}.pb-f1 strong{flex:0 0 auto;font-size:18px;font-weight:900;white-space:nowrap}.pb-f1 strong.up,.pb-fk i.up,.pb-fp em.up{color:var(--up,#e03131)}.pb-f1 strong.dn,.pb-fk i.dn,.pb-fp em.dn{color:var(--down,#1971c2)}" +
    ".pb-f2{font-size:11.5px;color:var(--sub);line-height:1.4}.pb-fc{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px!important}.pb-fc span{font-size:12px;font-weight:800;border-radius:8px;padding:3px 8px;white-space:nowrap;display:inline-block;background:var(--panel,#fff);color:var(--sub)}.pb-fc span.up{color:var(--up,#e03131);background:rgba(224,49,49,.09)}.pb-fc span.dn{color:var(--down,#1971c2);background:rgba(25,113,194,.09)}" +
    ".pb-fk{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:6px!important;font-size:12.5px;line-height:1.4}.pb-fk em{font-style:normal;font-size:11px;color:var(--sub);font-weight:700}.pb-fk span{font-weight:700;white-space:nowrap}.pb-fk span.off{opacity:.45}.pb-fk i{font-style:normal;font-size:11.5px;font-weight:800}" +
    /* 12/18 오늘 화면의 떠 있는 「← 뒤로」가 종목 줄 오른쪽 숫자를 가림 → 오늘에선 화살표만(글자는 화면 읽기용으로 남음) */
    "html[data-tab=home] body #backbtn{padding:0!important;width:44px!important;height:44px!important;right:8px!important;justify-content:center}html[data-tab=home] body #backbtn span{display:none}" +
    ".pb-f0{margin:0;padding:10px 11px;border-radius:12px;background:var(--panel2);font-size:14px;font-weight:800;line-height:1.45;word-break:keep-all}.pb-f0 small{display:block;margin-top:2px;font-size:12px;font-weight:500;color:var(--sub)}" +
    ".pb-fp{margin-top:8px;padding:9px 11px;border-radius:12px;border:1px solid var(--line)}.pb-fp>b{font-size:13px;font-weight:900}.pb-fp>small{display:block;font-size:11.5px;color:var(--sub);line-height:1.45;word-break:keep-all}.pb-fp p{display:grid;grid-template-columns:4.8em minmax(0,1fr) auto auto;gap:6px;align-items:center;margin:5px 0 0;font-size:12.5px}.pb-fp p span small{font-size:11px;color:var(--sub)}.pb-fpb{height:8px;border-radius:99px;background:var(--panel2);overflow:hidden}.pb-fpb i{display:block;height:100%;border-radius:99px;background:var(--text);opacity:.55}.pb-fp strong{font-weight:900;white-space:nowrap;text-align:right}.pb-fp em{font-style:normal;font-weight:700;white-space:nowrap;text-align:right;font-size:12px}" +
    ".pb-mr{display:grid;gap:6px}.pb-mr>div{background:var(--panel2);border-radius:12px;padding:8px 11px;min-width:0}.pb-mr>div.c{background:none;border:1px dashed var(--line)}.pb-mr p{margin:0}.pb-m1{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:15px;line-height:1.35}.pb-m1 span{min-width:0}.pb-m1 u{display:inline-block;width:9px;height:9px;border-radius:99px;margin-right:6px;text-decoration:none}.pb-m1 b{font-weight:900}.pb-m1 small{font-size:11.5px;color:var(--sub);font-weight:600}.pb-m1 strong{flex:0 0 auto;font-size:17px;font-weight:900;white-space:nowrap}.pb-m2{font-size:12px;color:var(--sub);line-height:1.45;word-break:keep-all;margin-top:1px!important}.pb-m2 i{font-style:normal;font-size:11px;opacity:.8}.pb-m2 em{font-style:normal;font-size:11px}" +
    ".pb-fg{margin:10px 0 5px!important;font-size:13.5px;font-weight:900;line-height:1.4;word-break:keep-all}.pb-fg small{font-size:11.5px;font-weight:500;color:var(--sub)}.pb-fv{margin-top:5px!important;font-size:12.5px;font-weight:800;line-height:1.4}.pb-fv.t-ok{color:#2b8a3e}.pb-fv.t-mid{color:#b7791f}.pb-tb{margin:7px 0 0!important;padding:7px 9px;border-radius:9px;background:rgba(124,58,237,.08);font-size:12.5px;font-weight:800;line-height:1.45;word-break:keep-all}.pb-tb i{font-style:normal;font-size:11px;font-weight:800;color:#b7791f;border:1px solid currentColor;border-radius:6px;padding:0 4px;margin-left:3px}.pb-tb small{display:block;font-size:11.5px;font-weight:500;color:var(--sub);margin-top:2px}.pb-fv.bad{color:#c2410c}" +
    ".pb-fsb{margin-top:7px;padding:9px 11px;border-radius:12px;border:1px solid var(--line)}.pb-fsb>b{font-size:13px;font-weight:900}.pb-fsb p{margin:6px 0 0;font-size:13px;line-height:1.4}.pb-fsb p>span:first-child{display:flex;justify-content:space-between;gap:8px;font-weight:800}.pb-fsb strong.up{color:var(--up,#e03131)}.pb-fsb strong.dn{color:var(--down,#1971c2)}.pb-fsb .pb-fk{margin-top:2px!important}" +
    ".pb-fav{margin:8px 0 0!important;padding:8px 11px;border-radius:12px;background:rgba(25,113,194,.07);font-size:12.5px;line-height:1.5;word-break:keep-all}.pb-fav b{font-weight:900}" +
    ".pb-fp p.x{margin-top:1px;grid-template-columns:4.8em minmax(0,1fr)!important}.pb-fpx{font-size:11.5px;color:var(--sub);line-height:1.4}.pb-fpx b.up{color:var(--up,#e03131)}.pb-fpx b.dn{color:var(--down,#1971c2)}" +
    ".pb-fq{margin-top:10px;padding:9px 11px;border-radius:12px;border:1px solid var(--line)}.pb-fq>b{font-size:13px;font-weight:900}.pb-fq p{display:flex;justify-content:space-between;gap:8px;margin:4px 0 0;font-size:13px}.pb-fq strong{font-weight:900}.pb-fq strong.up{color:var(--up,#e03131)}.pb-fq strong.dn{color:var(--down,#1971c2)}.pb-fq small{display:block;margin-top:3px;font-size:11.5px;color:var(--sub);line-height:1.45}" +
    /* 🧹 12/16 깔끔화 — 단계 탭 · 나라 탭 · 종목 한 줄 · 작은 안내 줄 · ☎️/💼 한 줄 */
    ".pb-stp,.pb-ct{display:flex;gap:6px;margin:10px 0 8px}.pb-stp button,.pb-ct button{flex:1 1 0;min-width:0;min-height:44px;padding:6px 4px;border-radius:12px;border:1px solid var(--line);background:var(--panel2);color:var(--text);font:inherit;font-size:14px;font-weight:800;line-height:1.2;cursor:pointer;white-space:nowrap}" +
    ".pb-stp button small,.pb-ct button small{display:block;font-size:11px;font-weight:700;color:var(--sub);margin-top:1px}.pb-stp button.on,.pb-ct button.on{background:var(--text);color:var(--bg,#fff);border-color:var(--text)}.pb-stp button.on small,.pb-ct button.on small{color:inherit;opacity:.75}.pb-ct button.off{opacity:.55}.pb-ct button.off.on{opacity:1}.pb-ct{margin-top:6px}.pb-ct button{font-size:13.5px}" +
    ".pb-fc3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:5px 0 4px!important}.pb-fc3 span{border-radius:9px;padding:4px 7px;font-size:13.5px;font-weight:900;white-space:nowrap;background:var(--panel)}.pb-fc3 span small{display:block;font-size:10.5px;font-weight:700;color:var(--sub)}.pb-fc3 span.up{color:var(--up,#e03131);background:rgba(224,49,49,.08)}.pb-fc3 span.dn{color:var(--down,#1971c2);background:rgba(25,113,194,.08)}@media (max-width:359px){.pb-fc3 span{padding:4px 5px;font-size:12.5px}.pb-fc3 span small{font-size:10px;letter-spacing:-.3px}}" +
    ".pb-fo{flex-wrap:nowrap!important}.pb-fo span{flex:1 1 0!important}" +
    ".pb-fn.tb .pb-fs>i,.pb-fn.tb .pb-fs>b{display:none}.pb-fn.tb .pb-fs{margin-top:2px}" +
    ".pb-sxl{display:grid;gap:6px}.pb-sx{background:var(--panel2);border-radius:12px;min-width:0}.pb-sx>summary{display:flex;align-items:center;gap:8px;padding:9px 11px;list-style:none;cursor:pointer;min-height:44px;box-sizing:border-box}.pb-sx>summary::-webkit-details-marker{display:none}" +
    ".pb-sx .sx-n{flex:1 1 auto;min-width:0;line-height:1.25}.pb-sx .sx-n b{font-size:15px;font-weight:900;word-break:keep-all}.pb-sx .sx-n small{display:block;margin-top:1px;font-size:12px;font-weight:700;color:var(--sub);word-break:keep-all}.pb-sx .sx-n small em,.pb-sx .sx-n small .sm{font-style:normal;white-space:nowrap}.pb-sx .sx-n small b{font-weight:900}.pb-sx .sx-n small b.up{color:var(--up,#e03131)}.pb-sx .sx-n small b.dn{color:var(--down,#1971c2)}" +
    ".pb-sx .sx-m{flex:0 1 auto;font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap;text-align:right}.pb-sx .sx-m b{font-weight:900}.pb-sx .sx-m b.up{color:var(--up,#e03131)}.pb-sx .sx-m b.dn{color:var(--down,#1971c2)}" +
    ".pb-sx>summary>strong{flex:0 0 auto;font-size:17px;font-weight:900;white-space:nowrap;min-width:3.6em;text-align:right}.pb-sx>summary>strong.up{color:var(--up,#e03131)}.pb-sx>summary>strong.dn{color:var(--down,#1971c2)}.pb-sx>summary>i{flex:none;font-style:normal;font-size:11px;color:var(--sub)}.pb-sx[open]>summary>i{transform:rotate(180deg)}" +
    ".pb-sxb{padding:0 11px 9px}.pb-sxb .pb-fr{padding:0;background:none}.pb-sxb .pb-fr p{margin:0}.pb-sxb .pb-fc{margin-top:5px}" +
    ".pb-sx .sx-n small{display:flex!important;flex-wrap:wrap;gap:0 11px;overflow:hidden}.pb-sx .sx-n small .sm.dv{position:relative}.pb-sx .sx-n small .sm.dv::before{content:\"·\";position:absolute;left:-8px}" +
    ".pb-bc{margin:2px 0 10px;border:1px solid var(--line);border-left:3px solid #7c3aed;border-radius:12px;background:var(--panel2)}.pb-bc>summary{display:flex;align-items:center;gap:8px;padding:9px 11px;cursor:pointer;list-style:none;min-height:44px}.pb-bc>summary::-webkit-details-marker{display:none}.pb-bc .bc-t{flex:1 1 auto;min-width:0}.pb-bc .bc-t em{display:block;font-style:normal;font-size:11.5px;font-weight:800;color:#7c3aed}.pb-bc .bc-t b{display:block;margin-top:1px;font-size:14.5px;font-weight:900;line-height:1.35;word-break:keep-all}.pb-bc>summary>i{flex:0 0 auto;font-style:normal;color:var(--sub);font-size:12px}.pb-bc[open]>summary>i{transform:rotate(180deg)}" +
    ".pb-bc .bc-b{padding:0 11px 10px}.pb-bc .bc-b p{margin:0 0 6px;font-size:13px;line-height:1.55;word-break:keep-all}.pb-bc .bc-i{display:flex;flex-wrap:wrap;gap:5px}.pb-bc .bc-i span{padding:3px 8px;border-radius:999px;background:var(--bg,#fff);border:1px solid var(--line);font-size:12px;line-height:1.4}.pb-bc .bc-i span.nw{border-color:#7c3aed}.pb-bc .bc-i span.ot{opacity:.6}.pb-bc .bc-n{font-weight:700}.pb-bc .bc-b small{display:block;font-size:11px;color:var(--sub);line-height:1.45}" +
    ".pb-fz{margin:6px 2px 0;font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}.pb-fz small{font-size:11.5px;opacity:.85}.pb-cb>.pb-fg:first-child,.pb-cb>.pb-fz:first-child{margin-top:2px}" +
    ".pb-q:not(.on){padding-top:12px;padding-bottom:12px}.pb-qh{display:flex;align-items:baseline;gap:8px;width:100%;background:none;border:0;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer;min-height:24px}.pb-qh b{flex:none;font-size:14px;font-weight:800;white-space:nowrap}.pb-qh span{flex:1;min-width:0;font-size:12.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}.pb-qh i{flex:none;font-style:normal;font-size:12px;color:var(--sub)}.pb-q.on .pb-qb{margin-top:6px}" +
    ".say-l.ez-mixc{display:flex;align-items:baseline;gap:8px;margin:0 0 8px;padding:12px 13px;border:1px solid var(--line);border-radius:14px;background:var(--panel)!important;font-size:14px!important;min-height:44px}.ez-mixc b{flex:none;font-weight:800;white-space:nowrap}.ez-mixc span{flex:1;min-width:0;text-align:right;font-size:12.5px;font-weight:700;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ez-mixc i{flex:none;font-style:normal;font-size:12px;color:var(--sub)}.ez-mixc.on{margin-bottom:6px}" +
    ".pb-fo{display:flex;align-items:baseline;gap:8px;width:100%;margin-top:7px;padding:10px 11px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer;min-height:44px}.pb-fo.on{border-color:var(--text);margin-bottom:6px}.pb-fo{flex-wrap:wrap}.pb-fo b{flex:0 1 auto;min-width:0;font-size:13.5px;font-weight:900;white-space:normal;word-break:keep-all}.pb-fo span{flex:1 1 5em;min-width:0;font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pb-fo i{flex:0 0 auto;font-style:normal;font-size:12px;color:var(--sub)}.pb-fsb{margin-top:0!important}" +
    ".pb-wl{border:1.5px solid #d9a520!important}.pb-wr{display:block;width:100%;margin:0;padding:8px 0;border:0;border-top:1px solid var(--line);background:none;color:var(--text);font:inherit;text-align:left;cursor:pointer}.pb-wr>span{display:flex;justify-content:space-between;gap:8px;font-size:15px}.pb-wr b{font-weight:900}.pb-wr strong{font-weight:900;white-space:nowrap}.pb-wr strong.up{color:var(--up,#e03131)}.pb-wr strong.dn{color:var(--down,#1971c2)}.pb-wr small{display:block;margin-top:2px;font-size:12.5px;color:var(--sub);line-height:1.45;word-break:keep-all}" +
    ".pb-ft{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px!important}.pb-ft span{font-size:11px;font-weight:700;color:var(--sub);border:1px solid var(--line);border-radius:7px;padding:2px 6px;white-space:nowrap}.pb-ft span.lk{color:#c2410c;border-color:rgba(194,65,12,.4)}.pb-fr.lk{opacity:.8}" +
    ".pb-fsend{display:block;width:100%;margin-top:10px;padding:11px 10px;border-radius:12px;border:0;background:var(--text);color:var(--bg,#fff);font:inherit;font-size:14.5px;font-weight:900;cursor:pointer;line-height:1.3}.pb-fsend small{display:block;font-size:11px;font-weight:500;opacity:.75;margin-top:2px}" +
    ".pb-lv{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:rgba(234,88,12,.08);font-size:12px;line-height:1.55;word-break:keep-all}.pb-lv.ok{background:rgba(22,163,74,.10)}" +
    /* 시황 */
    ".pb-m{display:flex;flex-direction:column;gap:8px}.pb-mi{border:1px solid var(--line);border-radius:12px;padding:8px 11px;background:var(--panel2)}.pb-mi summary{list-style:none;cursor:pointer;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.pb-mi summary::-webkit-details-marker{display:none}" +
    ".pb-mi summary>b{font-size:14px;font-weight:900}.pb-mi summary>span{display:flex;gap:4px}.pb-mi summary>small{flex:0 0 100%;font-size:12.5px;color:var(--sub);line-height:1.45}" +
    ".pb-mi i,.pb-mir>i{font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:999px;background:var(--panel);border:1px solid var(--line)}.pb-mi i.ok,.pb-mir>i.ok{color:#2b8a3e}.pb-mi i.no,.pb-mir>i.no{color:#d9480f}.pb-mi i.hold,.pb-mir>i.hold{color:var(--sub)}" +
    ".pb-mir{display:flex;gap:8px;align-items:flex-start;margin:8px 0 0;font-size:12.5px;line-height:1.5}.pb-mir>span{min-width:0}.pb-mir b{display:block;font-weight:700}.pb-mir small{display:block;color:var(--sub)}" +
    ".pb-len{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.pb-len button{font:inherit;color:var(--text);background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:7px 4px;cursor:pointer;min-height:48px}.pb-len button b{display:block;font-size:15px;font-weight:900}.pb-len button small{display:block;font-size:11.5px;color:var(--sub)}.pb-len button.on{border:1.5px solid var(--acc);background:rgba(37,99,235,.10)}" +
    ".pb-30 p{display:flex;gap:8px;margin:0;padding:7px 0;border-top:1px solid var(--line);font-size:14px;line-height:1.55;word-break:keep-all}.pb-30 p:first-child{border-top:0}.pb-30 i{flex:0 0 22px;height:22px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:900;font-size:12px;background:var(--panel2);color:var(--acc)}.pb-30 span{min-width:0}.pb-dl span{font-weight:800}" +
    "html[data-pbl=s] #mo19,html[data-pbl=f] #mo19{display:none!important}" +
    "#pbm2{display:flex;flex-direction:column;gap:10px;margin:0 0 12px}#pbm2 .card{margin:0}" +
    ".pb-chr{padding:8px 0;border-top:1px solid var(--line);display:grid;grid-template-columns:minmax(0,1fr) 18px minmax(0,1fr);gap:6px;align-items:stretch}.pb-chr:first-of-type{border-top:0}" +
    ".pb-chb{background:var(--panel2);border-radius:12px;padding:7px 9px;min-width:0}.pb-chb small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pb-chb b{display:block;font-size:17px;font-weight:900}.pb-chb b.up{color:var(--up,#e03131)}.pb-chb b.dn{color:var(--down,#1971c2)}.pb-chb span{display:block;font-size:11.5px;line-height:1.4;color:var(--sub);word-break:keep-all}" +
    ".pb-ar{align-self:center;font-style:normal;text-align:center;color:var(--sub);font-weight:900}.pb-chn{grid-column:1 / -1;margin:2px 0 0;font-size:12.5px;line-height:1.5}.pb-chn em{font-style:normal;font-weight:800}" +
    ".pb-note{margin:6px 0 0;font-size:11.5px;color:var(--sub);line-height:1.45}.pb-sub{margin:10px 0 4px;font-size:13px;font-weight:800}.pb-sub small{font-weight:500;color:var(--sub)}" +
    ".pb-cal{padding:8px 0;border-top:1px solid var(--line)}.pb-cal:first-of-type{border-top:0}.pb-calh{margin:0 0 6px;font-size:14px;line-height:1.45}.pb-calh small{color:var(--sub);font-size:12px}" +
    ".pb-calg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.pb-calg span{background:var(--panel2);border-radius:11px;padding:6px 9px;min-width:0}.pb-calg small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pb-calg b{display:block;font-size:14px;font-weight:900}.pb-calg b.up{color:var(--up,#e03131)}.pb-calg b.dn{color:var(--down,#1971c2)}.pb-calg em{display:block;font-style:normal;font-size:11.5px;color:var(--sub)}" +
    ".pb-oth{display:flex;flex-direction:column;gap:3px;font-size:12.5px;line-height:1.45}.pb-oth small{color:var(--sub)}";
  D.head.appendChild(st);
})();
;
__bk(96);
/* ======== ux1210.js ======== */
/* 🛗 12/10 A12/10-1 「선 엘리베이터 — 규칙선과 딜러 감마 전환선이 같은 층에 겹친 날」 (사용자 12/10 「네 추천대로」)
   🏠 🧾 오늘의 주문서 「다음 주문 후보」 줄 끝 「🛗 선 층 보기」 → 아래에서 올라오는 창.
   시장 하나의 선들을 세로로 쌓음: 지금 · 20일선 · 50일선 · 200일선 · 규칙선 · 고점 · (미국만) 딜러 감마 전환선.
   층 사이 간격 = 실제 거리(%)에 비례(너무 붙거나 멀면 잘라 냄). 층마다 「여기를 넘으면 무엇이 바뀌나」 한 줄.
   두 선이 0.3% 안이면 한 층으로 합침 — 감마 전환선이 규칙선·평균선과 겹치면 「🧲 겹친 층」으로 크게.
   자료: say.json facts(판정 종가 · 20·50·200일선 · 고점 대비) · window.__ezE.grid(지금 값 · 규칙선 · 주식 몫 · say.js 와 같은 숫자)
        · archive/x/gex.json(서버가 SPY 옵션으로 어림 · 「방향 신호 아님 · 흔들림 설명용」 그대로).
   원칙: 새 판정 없음 · 숫자는 원본 그대로 · 감마를 비중·규칙에 쓰지 않음 · 사라·팔라는 말 없음. 끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var D = document, RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국 S&P500", nikkei: "닛케이", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크", sox: "미 반도체", nasdaq: "나스닥100"};
  var ORD = ["sp500", "nasdaq", "kospi", "kosdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"];
  var MERGE = 0.3, SEL = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function sg(v){ var a = Math.abs(v).toFixed(1); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000));
    return (window.getJSON ? getJSON(q, {ttl: ttl || 300000}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function gOf(k){ return grid().filter(function(g){ return g.key === k; })[0] || null; }
  function defKey(){
    var up = grid().filter(function(g){ return g.share != null && g.share < 100 && g.dist != null && g.key !== "nasdaq"; }).sort(function(a, b){ return a.dist - b.dist; })[0];
    return up ? up.key : "sp500";
  }
  function dAgo(d){ try { return Math.round((Date.now() + 9 * 3600e3 - new Date(d + "T00:00:00Z")) / 864e5); } catch(x) { return 99; } }

  /* 층 만들기 */
  function floors(k, S, G){
    var F = (S && S.facts && S.facts[k]) || null, g = gOf(k), gUs = null;
    /* 🩹 12/11 사용자 「왜 나스닥은 없어」 — 13곳 맞춤. 나스닥100은 💼 미국 묶음 규칙(S&P500 선)을 함께 쓰므로 grid 의 선·거리는 S&P500 단위 →
       나스닥 층에는 나스닥 자기 20·50·200일선·고점만 올리고, 규칙은 「S&P500 몇에서 바뀜」 한 줄로 따로 말함 */
    if (k === "nasdaq" && g){ gUs = g; g = null; }
    if (!F && !g) return null;
    var now = null, nowSrc = "";
    if (g && g.line != null && g.dist != null){ now = g.line / (1 + g.dist / 100); nowSrc = "오늘 화면 값"; }
    else if (g && g.line != null && g.ddn != null){ now = g.line / (1 - g.ddn / 100); nowSrc = "오늘 화면 값"; }
    else if (F && F.close){ now = F.close; nowSrc = md(F.asof) + " 종가"; }
    if (!now) return null;
    if (gUs && gUs.share != null) nowSrc += " · 미국 규칙 주식 " + gUs.share + "%";
    var L = [];
    function add(v, kind, name, txt, src){ if (v != null && isFinite(v) && v > 0) L.push({v: v, kind: kind, name: name, txt: txt || "", src: src || ""}); }
    var usC = k === "sp500" && S && S.us ? S.us : null;
    if (F){
      add(F.m20, "ma", "20일선", usC && usC.cond2 ? "규칙 글: " + usC.cond2 : "");
      add(F.m50, "ma", "50일선", "");
      add(F.m200, "ma", "200일선", "");
      if (F.dd != null && F.dd < -0.5 && F.close) add(F.close / (1 + F.dd / 100), "hi", "고점", "판정 종가가 고점보다 " + sg(F.dd));
    }
    if (g && g.line != null){
      var t = "";
      if (g.dist != null && g.share != null && g.nxt != null) t = "넘으면 주식 " + g.share + "% → " + g.nxt + "%" + (g.hold ? " · " + g.hold : "");
      else if (g.ddn != null && g.share != null && g.dnto != null) t = "아래로 마감하면 주식 " + g.share + "% → " + g.dnto + "%";
      if (usC && usC.cond) t = usC.cond + (g.share != null && g.nxt != null ? " · 주식 " + g.share + "% → " + g.nxt + "%" : "");
      add(g.line, "rule", "규칙선", t);
    }
    if (k === "sp500" && G && G.flip_spx && G.date && dAgo(G.date) <= 4){
      var above = G.flip_spx > now, neg = G.sign === "neg";
      add(G.flip_spx, "gex", "감마 전환선", (neg ? "딜러 감마 음(−) — 오를 때도 내릴 때도 폭이 커지기 쉬운 구간 · " + (above ? "이 위로 올라서야 흔들림이 잦아드는 쪽" : "") : "딜러 감마 양(+) — 흔들림이 줄어드는 구간 · " + (above ? "" : "이 아래로 내려가면 흔들림이 커지는 쪽")).replace(/ · $/, "") + " · 방향 신호 아님", md(G.date) + " 마감 · SPY 옵션 어림");
    }
    // 같은 값(0.05% 안)인 평균선·규칙선은 이름을 합침 (규칙선 = 200일선 등)
    L.sort(function(a, b){ return b.v - a.v; });
    var grp = [];
    L.forEach(function(x){
      var last = grp[grp.length - 1];
      if (last && Math.abs(last.ref / x.v - 1) * 100 < MERGE) last.items.push(x); else grp.push({ref: x.v, items: [x]});
    });
    grp.forEach(function(q){
      q.v = q.items.reduce(function(s, x){ return s + x.v; }, 0) / q.items.length;
      q.d = (q.v / now - 1) * 100;
      q.gex = q.items.some(function(x){ return x.kind === "gex"; });
      q.rule = q.items.some(function(x){ return x.kind === "rule" || x.kind === "ma"; });
      q.mag = q.gex && q.rule;
      /* 🩹 12/11 사용자 지적 — 20일선(7,294)과 감마선(7,310)이 겹친 걸 「규칙선과 감마 전환선」이라 불러 규칙선 카드(7,373)와 숫자가 어긋났음 → 짝 이름을 실제 선 이름으로 */
      q.isRule = q.items.some(function(x){ return x.kind === "rule"; });
      var pn = []; q.items.forEach(function(x){ if (x.kind !== "gex" && pn.indexOf(x.name) < 0) pn.push(x.name); });
      q.pair = q.isRule ? "규칙선" : pn.join("·");
      q.same = q.items.length > 1;
    });
    var usRule = null;
    if (gUs && gUs.line != null) usRule = "나스닥100은 S&P500과 한 묶음 규칙이에요 — S&P500이 " + n0(gUs.line) + (gUs.dist != null ? " 위로 올라서면(지금보다 " + sg(gUs.dist) + ")" : gUs.ddn != null ? " 아래로 마감하면" : "") + " 미국 주식 몫이 " + (gUs.share != null ? gUs.share + "% → " + (gUs.nxt != null ? gUs.nxt : gUs.dnto != null ? gUs.dnto : "?") + "%" : "바뀜") + " (나스닥 자기 선이 아니라 S&P500 선 기준)";
    return {k: k, now: now, nowSrc: nowSrc, g: g, F: F, grp: grp, usRule: usRule};
  }

  function floorHtml(q){
    var vs = q.items.map(function(x){ return n0(x.v); }).filter(function(v, i, a){ return a.indexOf(v) === i; });
    var names = [], seen = {};
    q.items.forEach(function(x){ if (!seen[x.name]){ seen[x.name] = 1; names.push(x.name); } });
    var nm = names.join(" = ");
    var txt = q.items.filter(function(x){ return x.txt; }).map(function(x){ return (q.same ? "<b>" + e(x.name) + "</b> " : "") + e(x.txt) + (x.src ? ' <small>(' + e(x.src) + ')</small>' : ''); });
    var cls = "lv-f" + (q.mag ? " mag" : q.items.some(function(x){ return x.kind === "rule"; }) ? " rule" : q.gex ? " gex" : "");
    return '<div class="' + cls + '"><span class="lv-d ' + (q.d >= 0 ? "up" : "dn") + '">' + sg(q.d) + '</span><div class="lv-b">' +
      (q.mag ? '<p class="lv-mg">🧲 겹친 층 — ' + e(q.pair) + '과 감마 전환선 차이 ' + (function(){ var gv = q.items.filter(function(x){ return x.kind === "gex"; })[0].v, o = q.items.filter(function(x){ return x.kind === (q.isRule ? "rule" : "ma"); }).map(function(x){ return Math.abs(x.v / gv - 1) * 100; }); return Math.min.apply(null, o).toFixed(2); })() + '%</p>' : '') +
      '<p class="lv-n"><em>' + vs.join(" / ") + '</em><b>' + e(nm) + '</b></p>' +
      (txt.length ? '<p class="lv-t">' + txt.join("<br>") + '</p>' : '') + '</div></div>';
  }
  function gap(a, b){ var pc = Math.abs(a - b); return Math.max(4, Math.min(44, Math.round(pc * 12))); }
  function bodyHtml(M){
    if (!M) return '<p class="lv-note">이 시장 선 자료가 아직 없어요</p>';
    var up = M.grp.filter(function(q){ return q.d > 0.0001; }), dn = M.grp.filter(function(q){ return q.d <= 0.0001; });
    var h = '<div class="lv-sh">', prev = null;
    up.forEach(function(q){ if (prev != null) h += '<i class="lv-gap" style="height:' + gap(prev, q.d) + 'px"></i>'; h += floorHtml(q); prev = q.d; });
    if (prev != null) h += '<i class="lv-gap" style="height:' + gap(prev, 0) + 'px"></i>';
    h += '<div class="lv-now"><span>🛗 지금</span><b>' + n0(M.now) + '</b><small>' + e(M.nowSrc) + (M.g && M.g.share != null ? ' · 규칙 주식 ' + M.g.share + '%' : '') + '</small></div>';
    prev = 0;
    dn.forEach(function(q){ h += '<i class="lv-gap" style="height:' + gap(prev, q.d) + 'px"></i>' + floorHtml(q); prev = q.d; });
    h += '</div>';
    var mag = M.grp.filter(function(q){ return q.mag; })[0];
    if (mag){ var mv = mag.items.map(function(x){ return x.v; }), lo = Math.min.apply(null, mv), hi = Math.max.apply(null, mv); }
    if (mag){
      var rq = M.grp.filter(function(q){ return q.isRule; })[0], fl = '<b>' + (n0(lo) === n0(hi) ? n0(lo) : n0(lo) + "~" + n0(hi)) + '</b> 층';
      h = '<p class="lv-hl">🧲 오늘 ' + fl + '에 ' + e(mag.pair) + '과 딜러 감마 전환선이 겹쳐 있어요 — 지금보다 ' + sg(mag.d) + '. ' +
        (mag.isRule ? '규칙은 그 층에서 몫이 바뀌고, 감마는 그 층을 기준으로 흔들림의 성격이 바뀌는 자리(어림)예요.'
          : '감마는 그 층을 기준으로 흔들림의 성격이 바뀌는 자리(어림)예요.' +
            mag.items.filter(function(x){ return x.kind === "ma" && /^규칙 글: /.test(x.txt); }).map(function(x){ return ' 이 층의 ' + e(x.name) + '은 규칙 글에도 있어요 — ' + e(x.txt.replace(/^규칙 글: /, "")) + '.'; }).join("") +
            (rq ? ' 다시 다 사는 규칙선은 그 위 <b>' + n0(rq.v) + '</b>(' + sg(rq.d) + ')이에요.' : '')) + '</p>' + h;
    }
    if (M.usRule) h = '<p class="lv-hl lv-us">🇺🇸 ' + e(M.usRule) + '</p>' + h;
    return h;
  }
  function chips(k){
    return '<div class="lv-ch">' + ORD.filter(function(x){ return gOf(x) || (SEL.S && SEL.S.facts && SEL.S.facts[x]); }).map(function(x){ return '<button type="button" data-lvk="' + x + '" class="' + (x === k ? "on" : "") + '">' + e(NM[x] || x) + '</button>'; }).join("") + '</div>';
  }
  function render(){
    var b = D.querySelector("#sheet .lv-root"); if (!b) return;
    var M = floors(SEL.k, SEL.S, SEL.G);
    b.innerHTML = chips(SEL.k) + bodyHtml(M) +
      '<p class="lv-note">선은 판정 종가 기준(' + e(SEL.S && SEL.S.asof ? md(SEL.S.asof) : "") + ') · 「지금」은 오늘 화면 값 · 층 간격은 실제 거리에 비례(너무 붙거나 먼 곳은 줄임) · 0.3% 안의 선은 한 층으로' +
      (SEL.k === "nasdaq" ? ' · 딜러 감마 자료는 S&P500(SPY)만 있어 나스닥엔 감마 층이 없어요' : '') +
      (SEL.k === "sp500" ? ' · 감마 전환선은 서버가 SPY 옵션으로 어림한 값이라 유료 자료와 숫자가 다를 수 있고, 확률·비중·규칙에는 쓰지 않아요(흔들림 설명용 · 방향 신호 아님)' : '') +
      ' · 사라·팔라는 뜻 아님</p>';
  }
  function open(k){
    try { if (window.navPush) navPush({t: "go", key: window.cur, id: window.curDate}); } catch(x) {}
    if (window.closeSheet) closeSheet();
    var sh = D.createElement("div"); sh.id = "sheet";
    sh.innerHTML = '<div class="sh-top"><button aria-label="닫기" class="sh-x" onclick="goBack()">✕</button><b>🛗 선 엘리베이터</b></div><div class="sh-body"><div class="lv-root no-clp"><div class="loading">불러오는 중…</div></div></div>';
    D.body.appendChild(sh); D.body.classList.add("sheet-open"); try { updBack(); } catch(x) {}
    SEL = {k: k || defKey(), S: null, G: null};
    Promise.all([gj(RM + "say.json", 120000), gj("archive/x/gex.json", 600000)]).then(function(r){ if (!SEL) return; SEL.S = r[0]; SEL.G = r[1]; render(); });
  }
  window.__lvOpen = open;
  D.addEventListener("click", function(ev){
    var t = ev.target.closest && ev.target.closest("[data-lvk]");
    if (t && SEL && t.closest("#sheet")){ SEL.k = t.getAttribute("data-lvk"); render(); return; }
    var o = ev.target.closest && ev.target.closest(".lv-go");
    if (o){ ev.preventDefault(); open(o.getAttribute("data-lvo") || null); }
  });

  /* 주문서 「다음 주문 후보」 줄 끝에 단추 — pb1207.js 가 다시 그려도 다시 붙음 */
  function deco(){
    [].forEach.call(D.querySelectorAll(".pb-or .pb-onx"), function(p){
      if (p.querySelector(".lv-go") || !/^다음 주문 후보/.test((p.textContent || "").trim())) return;
      var b = D.createElement("button"); b.type = "button"; b.className = "lv-go"; b.textContent = "🛗 선 층 보기";
      p.appendChild(b);
    });
  }
  var tm = 0;
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; deco(); }, 120); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("DOMContentLoaded", deco);

  var st = D.createElement("style");
  st.textContent =
    ".lv-go{display:inline-block;margin:4px 0 0 6px;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--txt,inherit);font-size:12px;font-weight:700;cursor:pointer}" +
    ".lv-ch{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}.lv-ch::-webkit-scrollbar{display:none}" +
    ".lv-ch button{flex:0 0 auto;padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:inherit;font-size:12.5px}.lv-ch button.on{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700}" +
    ".lv-us{background:var(--panel2)!important;border-color:var(--line)!important}.lv-root{padding-bottom:24px}" +
    ".lv-hl{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);font-size:13.5px;line-height:1.5}" +
    ".lv-sh{position:relative;padding-left:14px;margin:4px 0 8px}.lv-sh:before{content:'';position:absolute;left:4px;top:0;bottom:0;width:3px;border-radius:3px;background:var(--line)}" +
    ".lv-gap{display:block}" +
    ".lv-f{display:flex;gap:8px;align-items:flex-start;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:7px 10px;position:relative}" +
    ".lv-f:before{content:'';position:absolute;left:-14px;top:15px;width:12px;height:2px;background:var(--sub)}" +
    ".lv-f.rule{border-color:var(--acc)}.lv-f.gex{border-style:dashed}" +
    ".lv-f.mag{border:2px solid #f59e0b;background:rgba(245,158,11,.10)}" +
    ".lv-d{flex:0 0 60px;white-space:nowrap;font-size:12.5px;font-weight:800;text-align:right;padding-top:1px}" +
    ".lv-b{flex:1;min-width:0}.lv-b p{margin:0}.lv-n{display:flex;align-items:baseline;flex-wrap:wrap;column-gap:8px;font-size:13.5px}.lv-n em{font-style:normal;font-weight:800;white-space:nowrap;font-size:14.5px}.lv-n b{word-break:keep-all}" +
    ".lv-t{font-size:12px;color:var(--sub);line-height:1.45;margin-top:2px!important}.lv-t small{font-size:11px}" +
    ".lv-mg{font-size:12px;font-weight:800;color:#f59e0b;margin-bottom:2px!important}" +
    ".lv-now{display:flex;align-items:baseline;gap:8px;padding:8px 12px;border-radius:12px;background:var(--acc);color:#fff;position:relative}" +
    ".lv-now:before{content:'';position:absolute;left:-17px;top:12px;width:9px;height:9px;border-radius:50%;background:var(--acc)}" +
    ".lv-now span{font-size:13px;font-weight:700}.lv-now b{font-size:18px}.lv-now small{font-size:11.5px;opacity:.9}" +
    ".lv-note{font-size:11.5px;color:var(--sub);line-height:1.5;margin:8px 2px 4px}";
  D.head.appendChild(st);
})();
;
__bk(97);
/* ======== ux1211.js ======== */
/* 🧾 12/11 A12/11-1 「주문마다 '그 뒤' 꼬리표 — 앱이 몫을 바꾼 날부터 지금까지」 (사용자 12/11 「네 추천대로」)
   🏠 🧾 오늘의 주문서 「최근 주문」 한 줄(날짜·방향만)을 주문마다 한 줄씩 「그 뒤」가 붙은 작은 표로 바꿈.
     예) 미국 S&P500·나스닥100 · 12/8 주식 100→50% · 3거래일째 · S&P500 −2.9% · 나스닥100 −2.7% · 100만원이면 바꾼 덕 +1.4만원
   · 맞은 주문·틀린 주문 같은 모양·같은 크기(✅/❌ 없음 · 「바꾼 덕 +」 / 「바꾼 탓 −」 숫자만)
   · 크게 움직인 날(코스피·S&P500 중 하나라도 오늘 ±2% 이상 — 급락·급등 둘 다)엔 주문서 맨 위(날씨 카드 바로 아래)로 올라옴
   · 「📋 고객에게 보내기」 = 같은 줄을 글로(카톡·문자 공유 창 · 안 되면 복사)
   자료: pb_today.json orders.last(주문 날·전→후 몫) · hist(종가 · d = 날짜 · 없으면 평일로 어림 표시)
        · 지금 값 = live_kr(코스피·코스닥) · live_us(S&P500) · live_ix(중국·홍콩·나스닥100) · 없으면 마지막 종가
   원칙: 새 판정 없음 · 기준은 「주문 날 종가 → 지금」 한 가지 · 효과 = (후 − 전) 몫 × 100만원 × 그 뒤 등락(세금·비용 뺀 어림)
        · 사라·팔라는 말 없음. 끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var D = document;
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nasdaq: "나스닥100", nikkei: "닛케이", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크", sox: "미 반도체"};
  var BIG = 2, DATA = null, LOADING = false;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v, d){ var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000));
    return (window.getJSON ? getJSON(q, {ttl: ttl || 300000}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function load(){
    if (DATA || LOADING) return; LOADING = true;
    Promise.all([gj("archive/x/pb_today.json", 300000), gj("archive/x/live_kr.json", 120000), gj("archive/x/live_us.json", 300000), gj("archive/x/live_ix.json", 300000)]).then(function(r){
      LOADING = false; if (!r[0]) return; DATA = {pb: r[0], kr: r[1], us: r[2], ix: r[3], at: Date.now()}; deco(true);
    });
  }
  /* 평일 세기(날짜 배열이 아직 없을 때의 어림) */
  function wd(a, b){ var n = 0, t = new Date(a + "T00:00:00Z"), z = new Date(b + "T00:00:00Z"); if (!(t < z)) return 0; while (t < z){ t.setUTCDate(t.getUTCDate() + 1); var w = t.getUTCDay(); if (w && w < 6) n++; } return n; }
  function baseClose(k, d){
    var H = DATA.pb.hist && DATA.pb.hist[k]; if (!H || !H.c || !H.c.length) return null;
    if (H.d && H.d.length){
      var off = H.c.length - H.d.length, i = H.d.lastIndexOf(d);
      if (i < 0){ for (var j = H.d.length - 1; j >= 0; j--) if (H.d[j] <= d){ i = j; break; } }   // 그날 쉬었으면 그 앞 종가
      return i < 0 ? null : {v: H.c[off + i], est: H.d[i] !== d};
    }
    var back = wd(d, H.last); if (back < 0 || back >= H.c.length) return null;
    return {v: H.c[H.c.length - 1 - back], est: true};
  }
  function nowVal(k){
    try {
      if ((k === "kospi" || k === "kosdaq") && DATA.kr && DATA.kr.index){ var x = DATA.kr.index[k === "kospi" ? 0 : 1]; if (x && x.last) return {v: x.last, live: x.status === "OPEN", d: DATA.kr.date}; }
      if (k === "sp500" && DATA.us && DATA.us.index){ var u = DATA.us.index.filter(function(i){ return /S&P/.test(i.name); })[0]; if (u && u.last) return {v: u.last, d: u.date || DATA.us.sess}; }
      if (DATA.ix && DATA.ix.ix && DATA.ix.ix[k] && DATA.ix.ix[k].close) return {v: DATA.ix.ix[k].close, d: DATA.ix.ix[k].asof};
    } catch(x) {}
    var H = DATA.pb.hist && DATA.pb.hist[k]; return H && H.c && H.c.length ? {v: H.c[H.c.length - 1], d: H.last} : null;
  }
  function tdays(k, d){   // 주문 날 뒤 지난 거래일 수(그 시장 종가 기준)
    var H = DATA.pb.hist && DATA.pb.hist[k]; if (!H) return null;
    var n = H.d && H.d.length ? H.d.filter(function(x){ return x > d; }).length : wd(d, H.last), nv = nowVal(k);
    return n + (nv && nv.d && nv.d > H.last ? 1 : 0);   // 지금 값이 마지막 종가보다 새 날(장중·오늘 종가)이면 오늘까지 셈
  }
  /* 주문 줄 만들기 — 미국 둘(S&P500·나스닥100)은 같은 날 같은 몫이면 한 줄 */
  function rows(){
    var L = ((DATA.pb.orders || {}).last || []).slice(), out = [], used = {};
    L.forEach(function(o, i){
      if (used[i]) return; var g = [o];
      if (o.k === "sp500" || o.k === "nasdaq"){
        L.forEach(function(p, j){ if (j !== i && !used[j] && (p.k === "sp500" || p.k === "nasdaq") && p.k !== o.k && p.d === o.d && p.to === o.to && p.from === o.from){ g.push(p); used[j] = 1; } });
        g.sort(function(a){ return a.k === "sp500" ? -1 : 1; });
      }
      used[i] = 1;
      var parts = g.map(function(x){ var b = baseClose(x.k, x.d), n = nowVal(x.k); return b && n && b.v ? {k: x.k, r: (n.v / b.v - 1) * 100, est: b.est, live: n.live} : {k: x.k, r: null}; });
      var ok = parts.filter(function(p){ return p.r != null; }), r = ok.length ? ok[0].r : null;   // 효과는 첫 시장(미국 = S&P500) 기준
      var eff = (o.from != null && r != null) ? (o.to - o.from) / 100 * 100 * r / 100 : null;     // 만원
      out.push({o: o, g: g, parts: parts, eff: eff, td: tdays(g[0].k, o.d), est: ok.some(function(p){ return p.est; }), live: ok.some(function(p){ return p.live; })});
    });
    return out;
  }
  function label(R){
    if (R.g.length > 1) return "미국 " + R.g.map(function(x){ return NM[x.k]; }).join("·");
    return NM[R.o.k] || R.o.k;
  }
  function effTxt(v){ if (v == null) return ""; var a = Math.abs(v), s = a < 0.05 ? "0" : (a < 10 ? a.toFixed(1) : Math.round(a)); return +s === 0 ? "바꾼 몫 차이 거의 없음" : (v > 0 ? "바꾼 덕 +" : "바꾼 탓 −") + s + "만원"; }
  function bigDay(){
    var m = 0, k = "";
    grid().forEach(function(g){ if ((g.key === "kospi" || g.key === "sp500") && g.chg != null && Math.abs(g.chg) > Math.abs(m)){ m = g.chg; k = g.key; } });
    return Math.abs(m) >= BIG ? {k: k, v: m} : null;
  }
  /* 🔧 12/17 「📋 고객에게 보내기」 글 — 12/16 한 줄 접기 때 이 함수가 빠져 누르면 「text is not defined」 오류였음 */
  function text(RS){
    var t = ["🧾 최근 주문 · 그 뒤"];
    RS.forEach(function(R){
      var o = R.o, dir = o.from == null ? "주식 " + o.to + "%" : "주식 " + o.from + "→" + o.to + "%";
      var rr = R.parts.map(function(p){ return p.r == null ? NM[p.k] + " 값 없음" : NM[p.k] + " " + sg(p.r) + "%"; }).join(" · ");
      t.push("· " + label(R) + " " + md(o.d) + " " + dir + (R.td != null ? " (" + (R.td === 0 ? "오늘 판정" : R.td + "거래일째") + ")" : "") + " → 그 뒤 " + rr + (R.eff != null ? " · 100만원이면 " + effTxt(R.eff) : ""));
    });
    t.push("※ 주문 날 종가 → 지금 · 세금·비용 뺀 어림 · 과거 결과이며 앞으로를 보장하지 않음");
    return t.join("\n");
  }
  var ATOPEN = false;
  function html(RS, big){   /* 🧊 12/16 11차 ⑨ 한 줄로 접음(크게 움직인 날은 펼침) · ⑬ 📼 지난 판정 기록 줄 */
    var sum = RS.map(function(R){ return e(label(R)).replace(/\s*S&amp;P500·나스닥100/, "") + (R.eff != null ? " " + effTxt(R.eff).replace(/^바꾼 /, "") : ""); }).slice(0, 2).join(" · ");
    var h = '<details class="at-d"' + (big || ATOPEN ? " open" : "") + '><summary class="at-hd"><b>🧾 최근 주문 · 그 뒤</b><span>' + (big ? '오늘 ' + e(NM[big.k]) + ' ' + sg(big.v) + '%' : sum) + '</span><i aria-hidden="true">▾</i></summary>';
    RS.forEach(function(R){
      var o = R.o, dir = o.from == null ? "주식 " + o.to + "%" : "주식 " + o.from + "→" + o.to + "%";
      var rr = R.parts.map(function(p){ return p.r == null ? e(NM[p.k]) + " 값 없음" : e(NM[p.k]) + " <b>" + sg(p.r) + "%</b>"; }).join(" · ");
      h += '<div class="at-r"><p class="at-1"><b>' + e(label(R)) + '</b> <span>' + md(o.d) + ' ' + dir + (R.td != null ? ' · ' + (R.td === 0 ? '오늘 판정' : R.td + '거래일째') : '') + '</span></p>' +
        '<p class="at-2">그 뒤 ' + rr + (R.eff != null ? ' <em>100만원이면 ' + effTxt(R.eff) + '</em>' : '') + '</p></div>';
    });
    var est = RS.some(function(R){ return R.est; }), live = RS.some(function(R){ return R.live; });
    h += '<p class="at-n">주문 날 종가 → 지금 · 맞은 주문·틀린 주문 같은 모양 · 효과 = 바꾼 몫 × 그 뒤 등락(세금·비용 뺀 어림)' + (live ? ' · 장중 값' : '') + (est ? ' · 주문 날 종가는 평일로 어림' : '') + '</p>';
    h += '<div class="at-bt"><button type="button" class="at-go">📋 고객에게 보내기</button><button type="button" class="at-tm" data-pbgo="tm">📼 지난 판정 전부 보기</button></div></details>';
    return h;
  }
  D.addEventListener("click", function(ev){ var sm = ev.target.closest && ev.target.closest(".at-d>summary"); if (sm) setTimeout(function(){ try { ATOPEN = !!sm.parentNode.open; } catch(x) {} }, 0); });
  function deco(force){
    var card = D.querySelector(".pb-or"); if (!card) return;
    var old = [].filter.call(card.querySelectorAll(".pb-onx"), function(p){ return /^최근 주문/.test((p.textContent || "").trim()); })[0];
    var mine = card.querySelector(".at-box");
    if (!old && !mine) return;            // 오늘 새 주문이 있는 날은 pb1207 이 이 줄을 안 그림 → 그대로 둠
    if (!DATA){ load(); return; }
    if (mine && !force && !old) return;
    var RS = rows(); if (!RS.length) return;
    LAST = RS;
    var big = bigDay(), box = mine || D.createElement("div");
    box.className = "at-box" + (big ? " big" : ""); box.innerHTML = html(RS, big);
    if (old) old.remove();
    if (big){ var hd = card.querySelector(".pb-hd"); if (hd && hd.nextSibling !== box) card.insertBefore(box, hd.nextSibling); }
    else { var tg = card.querySelector(".pb-tg"); if (!box.parentNode || box.nextSibling !== tg) card.insertBefore(box, tg || null); }
  }
  D.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest(".at-go"); if (!b || !LAST) return;
    ev.preventDefault(); var t = text(LAST);
    function copy(){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ try { (window.toast || function(){})("📋 복사했어요 — 카톡에 붙여 넣으세요"); } catch(x) {} }).catch(function(){}); }
    if (navigator.share) navigator.share({text: t}).catch(function(x){ if (x && x.name !== "AbortError") copy(); }); else copy();
  });
  var tm = 0;
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; deco(); }, 150); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("DOMContentLoaded", function(){ deco(); });
  setInterval(function(){ if (DATA && Date.now() - DATA.at > 300000){ DATA = null; load(); } }, 60000);

  var st = D.createElement("style");
  st.textContent =
    ".at-box{margin:8px 0 4px;padding:9px 11px;border-radius:12px;background:var(--panel2);border:1px solid var(--line)}" +
    ".at-box.big{margin:6px 0 10px;border-color:var(--acc)}" +
    ".at-hd{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin-bottom:4px}.at-hd b{font-size:13.5px}.at-hd span{font-size:11.5px;color:var(--sub)}" +
    ".at-r{padding:6px 0;border-top:1px dashed var(--line)}.at-r:first-of-type{border-top:0}" +
    ".at-r p{margin:0;line-height:1.45}.at-1{font-size:13.5px}.at-1 span{font-size:12px;color:var(--sub)}" +
    ".at-2{font-size:13px}.at-2 em{display:inline-block;font-style:normal;font-weight:800;margin-left:2px}" +
    ".at-n{font-size:11px;color:var(--sub);margin:4px 0 6px!important;line-height:1.45}" +
    ".at-d>summary{list-style:none;cursor:pointer;margin-bottom:0}.at-d>summary::-webkit-details-marker{display:none}.at-d>summary i{margin-left:auto;font-style:normal;color:var(--sub);font-size:12px}.at-d[open]>summary i{transform:rotate(180deg)}.at-d[open]>summary{margin-bottom:4px}.at-bt{display:flex;flex-wrap:wrap;gap:6px}.at-tm{padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--sub);font-size:12px;font-weight:700;cursor:pointer}" +
    ".at-go{padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:var(--panel);color:var(--txt,inherit);font-size:12px;font-weight:700;cursor:pointer}";
  D.head.appendChild(st);
})();
;
__bk(98);
/* ======== ux1216.js ======== */
/* ⏱ 12/16 A12/16-1 「지난번 본 뒤 바뀐 것만 — 열 때마다 'n시간 전 본 뒤' 띠」 (사용자 12/16 「오키 네 추천대로 진행」)
   🏠 오늘 맨 위 한 문장 카드 바로 아래 한 줄:
     「⏱ 2시간 전 본 뒤 — 과창판 몫 100→0% · 🇨🇳 새로 돌아섬 SMIC · 컵 대기 2→1 · 질문 1개 바뀜」
     바뀐 게 없으면 「⏱ 2시간 전 본 뒤 그대로 ✓ — 안 봐도 돼요」
   · 「상태」만 비교(숫자 잔떨림은 뺌): 13곳 주식 몫 · 종가 판정 날짜 · 선까지 거리 2%p 넘게 움직임 / 선을 넘음·내려감
     · ☎️ 질문 3개 · 👀 컵 돌파·대기·바닥 반등 수 · 🇨🇳 크는데 바닥권에서 돌아선 종목 이름
   · 칩을 누르면 그 카드로 내려가 잠깐 반짝 · 바뀐 카드 모서리에 노란 점
   · 「지난번」 = 10분 넘게 지난 마지막 열람(10분 안에 다시 열면 같은 비교를 그대로 보여 줌)
   자료: say.js 와 같은 숫자(window.__ezE.grid) · pb_today.json orders.asof · 화면의 ☎️·👀 글자 · archive/x/cn_growth.json
   저장: 이 휴대폰 localStorage("seen1216")만 — 서버에 안 올림 · 새 판정 없음 · 사라·팔라는 말 없음
   끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var D = document, KEY = "seen1216", GAP = 10 * 60000, DIST = 2;
  var MORE = false, DIFF = null, PREV_T = 0, CN = null, ASOF = "", BUSY = false;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function f1(v){ return (+v).toFixed(1); }
  function rd(){ try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch(x) { return null; } }
  function wr(o){ try { localStorage.setItem(KEY, JSON.stringify(o)); } catch(x) {} }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000));
    return (window.getJSON ? getJSON(q, {ttl: ttl || 300000}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function onHome(){ try { return !window.cur || cur() === "home"; } catch(x) { return true; } }

  /* 지금 상태 한 장 */
  function snap(){
    var G = grid(); if (!G.length || !D.querySelector(".say-head")) return null;
    var s = {t: Date.now(), asof: ASOF, m: {}, q: [], cup: null, cn: CN};
    G.forEach(function(g){ if (g.key === "nasdaq") return; s.m[g.key] = {n: g.key === "sp500" ? "미국" : g.name, sh: g.share, d: g.dist == null ? null : Math.round(g.dist * 10) / 10}; });
    var qb = D.querySelector(".pb-q");
    if (qb) [].forEach.call(qb.querySelectorAll("button, a, li"), function(b){
      var t = (b.textContent || "").replace(/\s+/g, " ").trim(), m = /^\d?\s*(.+?)\s*왜 오늘/.exec(t);
      if (m && s.q.indexOf(m[1]) < 0 && s.q.length < 5) s.q.push(m[1]);
    });
    s.cup = cupNow();
    return s;
  }

  function cupNow(){   // pick.js 요약 「☕ 컵 돌파 1 · 대기 2 · 🪃 바닥 반등 0」(대기·실패는 0이면 안 나옴)
    var el = D.querySelector(".pk-h") || D.getElementById("pickbox"), t = el ? (el.textContent || "") : "";
    if (!/돌파/.test(t)) return null;
    var b = /돌파\s*(\d+)/.exec(t), w = /대기\s*(\d+)/.exec(t), r = /바닥 반등\s*(\d+)/.exec(t);
    if (!b && !/돌파\s*없음/.test(t)) return null;
    return {b: b ? +b[1] : 0, w: w ? +w[1] : 0, r: r ? +r[1] : null};
  }

  /* 비교 — 상태가 바뀐 것만 */
  function diff(a, b){
    var out = [];
    if (a.asof && b.asof && a.asof !== b.asof){ var mm = /\d{4}-(\d\d)-(\d\d)/.exec(b.asof); out.push({k: "or", t: "새 종가 판정" + (mm ? " " + (+mm[1]) + "/" + (+mm[2]) : "")}); }
    Object.keys(b.m).forEach(function(k){
      var x = a.m[k], y = b.m[k]; if (!x) return;
      if (x.sh === 100 && y.sh === 50 && window.__ease && window.__ease.keys && window.__ease.keys[k]) return;   // 🪜 12/22 「절반 먼저」로 화면 숫자만 바뀐 것 — 시장이 바뀐 게 아님
      if (x.sh != null && y.sh != null && x.sh !== y.sh){ out.push({k: "or", t: y.n + " 몫 " + x.sh + "→" + y.sh + "%", w: 3}); return; }
      if (y.sh != null && y.sh >= 100) return;
      if (x.d == null || y.d == null) return;
      if (x.d > 0 && y.d <= 0){ out.push({k: "or", t: y.n + " 선을 넘음", w: 2}); return; }
      if (x.d <= 0 && y.d > 0){ out.push({k: "or", t: y.n + " 선 아래로", w: 2}); return; }
      if (Math.abs(y.d - x.d) >= DIST) out.push({k: "or", t: y.n + " 선까지 " + f1(x.d) + "→" + f1(y.d) + "%", w: 1});
    });
    if (a.q.length && b.q.length){ var nq = b.q.filter(function(q){ return a.q.indexOf(q) < 0; }).length; if (nq) out.push({k: "q", t: "☎️ 질문 " + nq + "개 바뀜"}); }
    if (a.cup && b.cup){
      var c = [];
      if (a.cup.b !== b.cup.b) c.push("돌파 " + a.cup.b + "→" + b.cup.b);
      if (a.cup.w !== b.cup.w) c.push("대기 " + a.cup.w + "→" + b.cup.w);
      if (a.cup.r != null && b.cup.r != null && a.cup.r !== b.cup.r) c.push("바닥 반등 " + a.cup.r + "→" + b.cup.r);
      if (c.length) out.push({k: "pk", t: "👀 컵 " + c.join(" · ")});
    }
    if (a.cn && b.cn){
      var nw = b.cn.filter(function(n){ return a.cn.indexOf(n) < 0; }), gone = a.cn.filter(function(n){ return b.cn.indexOf(n) < 0; });
      if (nw.length) out.push({k: "cn", t: "🇨🇳 새로 돌아섬 " + nw.slice(0, 2).join("·") + (nw.length > 2 ? " 외 " + (nw.length - 2) : "")});
      if (gone.length) out.push({k: "cn", t: "🇨🇳 빠짐 " + gone.slice(0, 2).join("·") + (gone.length > 2 ? " 외 " + (gone.length - 2) : "")});
    }
    // 몫·선 넘음이 먼저, 거리 움직임은 뒤 · 거리 줄은 3개까지만
    var or = out.filter(function(x){ return x.k === "or"; }).sort(function(p, q){ return (q.w || 0) - (p.w || 0); }), rest = out.filter(function(x){ return x.k !== "or"; });
    var far = or.filter(function(x){ return x.w === 1; }); or = or.filter(function(x){ return x.w !== 1; }).concat(far.slice(0, 3));
    if (far.length > 3) or.push({k: "or", t: "선까지 거리 " + (far.length - 3) + "곳 더"});
    return or.concat(rest);
  }

  function ago(t){
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return m + "분 전";
    var h = Math.round(m / 60), d0 = new Date(t), d1 = new Date();
    if (d0.toDateString() === d1.toDateString()) return h + "시간 전";
    var y = new Date(); y.setDate(y.getDate() - 1);
    var hh = d0.getHours() + ":" + ("0" + d0.getMinutes()).slice(-2);
    if (d0.toDateString() === y.toDateString()) return "어제 " + hh;
    return (d0.getMonth() + 1) + "/" + d0.getDate() + " " + hh;
  }

  /* 열 때마다 한 번: 저장된 「지난번」과 비교 */
  function run(){
    if (BUSY) return; var s = snap(); if (!s) return;
    if (s.cn == null && CN == null){ return; }   // 중국 목록을 받은 뒤에
    BUSY = true;
    var st = rd() || {}, prev = null;
    if (st.cur && s.t - st.cur.t >= GAP){ prev = st.cur; }
    else if (st.prev){ prev = st.prev; }
    wr({prev: prev, cur: s});
    if (prev){ DIFF = diff(prev, s); PREV_T = prev.t; } else { DIFF = null; PREV_T = 0; }
    BUSY = false; paint();
    if (!s.cup) [3000, 9000].forEach(function(ms){ setTimeout(function(){   // 👀 요약이 늦게 그려지는 날 — 찾으면 저장본에 채우고 다시 비교
      var o = rd(), c = cupNow(); if (!o || !o.cur || o.cur.cup || !c || o.cur.t !== s.t) return;
      o.cur.cup = c; s.cup = c; wr(o); if (prev){ DIFF = diff(prev, s); paint(); }
    }, ms); });
  }

  function paint(){
    var hd = D.querySelector(".say-head"); if (!hd) return;
    var box = D.getElementById("seen-strip");
    if (!PREV_T || !DIFF){ if (box) box.remove(); mark([]); return; }
    var h;
    if (!DIFF.length) h = '<p class="sn-1"><b>⏱ ' + ago(PREV_T) + ' 본 뒤 그대로 ✓</b><span>안 봐도 돼요</span></p>';
    else h = '<p class="sn-1"><b>⏱ ' + ago(PREV_T) + ' 본 뒤</b><span>바뀐 것 ' + DIFF.length + '개 · 누르면 그 카드로</span></p><div class="sn-cs">' +
      DIFF.map(function(x, i){ return '<button type="button" class="sn-c' + (i >= 5 && !MORE ? ' sn-x' : '') + '" data-sn="' + i + '">' + e(x.t) + '</button>'; }).join("") +
      (DIFF.length > 5 && !MORE ? '<button type="button" class="sn-c sn-more">＋' + (DIFF.length - 5) + '개 더</button>' : '') + '</div>';
    if (!box){ box = D.createElement("div"); box.id = "seen-strip"; box.setAttribute("data-noemo", "1"); }
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
    box.className = DIFF.length ? "sn-on" : "sn-ok";
    if (hd.nextSibling !== box) hd.parentNode.insertBefore(box, hd.nextSibling);
    mark(DIFF);
  }
  function tgt(k){
    if (k === "or") return D.querySelector(".pb-or");
    if (k === "q") return D.querySelector(".pb-q");
    if (k === "pk") return D.getElementById("pickbox") || D.querySelector(".pk-h");
    if (k === "cn") return D.querySelector('[data-pbopen="f"]');
    return null;
  }
  function mark(L){
    var ks = {}; L.forEach(function(x){ ks[x.k] = 1; });
    ["or", "q", "pk", "cn"].forEach(function(k){ var el = tgt(k); if (el) el.classList.toggle("sn-dot", !!ks[k]); });
  }
  D.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest(".sn-c"); if (!b || !DIFF) return;
    if (b.classList.contains("sn-more")){ ev.preventDefault(); MORE = true; paint(); return; }
    var x = DIFF[+b.getAttribute("data-sn")]; if (!x) return;
    ev.preventDefault();
    if (x.k === "cn" && window.__cnGo){ __cnGo(); return; }
    if (x.k === "q"){ var qb0 = D.querySelector(".pb-q:not(.on) [data-pbopen=\"q\"]"); if (qb0) qb0.click(); }   // 🧹 12/16 ☎️ 질문이 한 줄로 접혀 있으면 펴고 감
    var el = tgt(x.k); if (!el) return;
    var y = el.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({top: Math.max(0, y), behavior: "smooth"});
    el.classList.add("sn-hi"); setTimeout(function(){ el.classList.remove("sn-hi"); }, 1800);
  });

  function loadCN(){
    Promise.all([gj("archive/x/cn_growth.json", 600000), gj("archive/x/pb_today.json", 300000)]).then(function(r){
      var c = r[0]; CN = c && c.rows ? c.rows.filter(function(x){ return x.state === "go"; }).map(function(x){ return x.n; }) : [];
      ASOF = (r[1] && r[1].orders && r[1].orders.asof) || "";
      wait();
    });
  }
  var W = 0;
  function wait(){   // 홈이 다 그려지길 기다렸다가(☎️·👀 늦게 그려짐) 한 번 비교
    clearTimeout(W); var t0 = Date.now();
    (function f(){ if (onHome() && grid().length && D.querySelector(".pb-or") && (D.querySelector(".pb-q") || Date.now() - t0 > 8000)){ setTimeout(run, 1200); return; }
      if (Date.now() - t0 < 30000) W = setTimeout(f, 500); })();
  }
  var tm = 0;
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; if (DIFF) paint(); }, 200); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("visibilitychange", function(){ if (D.visibilityState === "visible"){ var st = rd(); if (st && st.cur && Date.now() - st.cur.t >= GAP) loadCN(); } });
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", loadCN); else loadCN();

  var css = D.createElement("style");
  css.textContent =
    "#seen-strip{margin:8px 0 2px;padding:8px 11px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}" +
    "#seen-strip.sn-on{border-color:#e0b100;box-shadow:inset 3px 0 0 #e0b100}" +
    "#seen-strip.sn-ok{padding:6px 11px}" +
    ".sn-1{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin:0;line-height:1.4}.sn-1 b{font-size:14px}.sn-1 span{font-size:12px;color:var(--sub)}" +
    ".sn-ok .sn-1 b{color:#1f9d63}.sn-x{display:none}" +
    ".sn-cs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}" +
    ".sn-c{padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--txt,inherit);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".sn-dot{position:relative}.sn-dot::after{content:'';position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:50%;background:#e0b100;box-shadow:0 0 0 2px var(--bg,#000);pointer-events:none}" +
    ".sn-hi{outline:2px solid #e0b100;outline-offset:2px;transition:outline-color .4s}";
  D.head.appendChild(css);
})();
;
__bk(99);
/* ======== ux1216b.js ======== */
/* ⚡ 12/16 A12/16-2 「누르자마자 0.3초 — 지난번 화면이 먼저 뜨고, 숫자만 착착 갈아끼움」 (사용자 12/16 「네 추천대로」)
   짝: index.html <main> 바로 밑 인라인 <script>(자료 한 번만 받기 · 무거운 자료 잠깐 뒤로 · 그림자 화면 먼저 띄우기)
   이 파일이 하는 일
   ① 저장: 🏠 오늘 칸이 다 그려지고 조용해지면(+ 앱을 떠날 때) 화면 위쪽 3장 분량을 이 휴대폰 localStorage("snap1216")에 적음
      · 그 화면에 쓰인 CSS 규칙만 골라(그림자 안에서 똑같이 보이게) 함께 적음 · 고객 이름 같은 입력값은 안 적음(HTML 글자만)
   ② 교체: 진짜 화면에 한 문장 카드(.say-head)와 🧾 주문서(.pb3)가 생기고 0.4초 조용하면 → 그림자를 걷고 진짜 화면을 보여 줌
      · 그림자와 진짜 화면에서 같은 자리 숫자가 달라진 곳만 노랗게 1.2초 반짝(보이는 화면 안 · 30곳 넘으면 날이 바뀐 것이라 반짝 생략)
   ③ getJSONdrop(새 자료 받기)을 부르면 ①번 「한 번만 받기」 저장도 같이 비움
   새 판정·새 숫자 없음 · 서버에 아무것도 안 올림. 끄기: index.html 📦list 에서 이 줄 빼기(인라인 쪽은 20초 안전장치로 혼자 걷힘). */
(function(){
  var W = window, D = document, KEY = "snap1216", MAXH = 3, CSSAGE = 10 * 60000;
  var cssCache = null, cssAt = 0, lastSave = 0, quietT = null, mo = null;

  if (W.getJSONdrop && !W.getJSONdrop.__g){ var od = W.getJSONdrop; W.getJSONdrop = function(){ try { if (W.__g1216clr) __g1216clr(); } catch(e) {} return od.apply(this, arguments); }; W.getJSONdrop.__g = 1; }

  function main(){ return D.getElementById("main"); }
  function onToday(){ var a = D.documentElement; return (a.getAttribute("data-hp") || "today") === "today" && (!a.getAttribute("data-tab") || a.getAttribute("data-tab") === "home"); }
  function ready(m){ return !!(m && m.querySelector(".say-head") && m.querySelector(".pb3")); }

  /* ---------- ① 저장 ---------- */
  function pick(m){   // 화면 위쪽 MAXH 장 안에 보이는 칸만 내용째, 나머지는 빈 껍데기(nth-child 규칙이 그대로 맞게)
    var top = m.getBoundingClientRect().top, lim = W.innerHeight * MAXH, keep = [], out = [];
    [].forEach.call(m.children, function(c){
      var r = c.getBoundingClientRect(), vis = r.height > 0 && r.top - top < lim;
      if (vis && c.tagName !== "SCRIPT" && c.id !== "ghost1216"){ keep.push(c); out.push(c.outerHTML.replace(/<script[\s\S]*?<\/script>/gi, "")); }
      else out.push("<" + c.tagName.toLowerCase() + (c.className && typeof c.className === "string" ? ' class="' + c.className.replace(/"/g, "") + '"' : "") + ' style="display:none"></' + c.tagName.toLowerCase() + ">");
    });
    return {keep: keep, html: out.join("")};
  }
  function strip(sel){ return sel.replace(/::?(before|after|placeholder|selection|marker|first-line|first-letter|backdrop|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g, "").replace(/:(hover|active|focus-visible|focus-within|focus|visited|link)\b/g, "").replace(/(^|,)\s*(?=,|$)/g, "$1*"); }
  function rw(sel){
    return sel.replace(/:root\b/g, ":host")
      .replace(/(^|[\s,>+~(])html((?:\[[^\]]*\]|\.[\w-]+|:not\([^)]*\))*)(?![\w-])/g, function(_, p, a){ return p + (a ? ":host(" + a + ")" : ":host"); })
      .replace(/(^|[\s,>+~(])body(?![\w-])/g, "$1#gwrap");
  }
  function collectCSS(m, keep){
    var acc = [];
    function hit(sel){
      var s = strip(sel); if (!s.trim()) return true;
      try { if (m.matches(s)) return true; for (var i = 0; i < keep.length; i++) if (keep[i].matches(s) || keep[i].querySelector(s)) return true; return false; }
      catch(e) { return true; }
    }
    function walk(rules, out){
      for (var i = 0; i < rules.length; i++){
        var r = rules[i];
        if (r.type === 1){ if (hit(r.selectorText)){ var t = r.cssText, b = t.indexOf("{"); out.push(rw(t.slice(0, b)) + t.slice(b)); } }
        else if (r.type === 4 || r.type === 12){ var inner = []; try { walk(r.cssRules, inner); } catch(e) {} if (inner.length) out.push((r.type === 4 ? "@media " + r.conditionText : "@supports " + r.conditionText) + "{" + inner.join("") + "}"); }
        else if (r.type === 7) out.push(r.cssText);
      }
    }
    [].forEach.call(D.styleSheets, function(sh){
      var o = sh.ownerNode; if (o && (o.id === "g1216d")) return;
      var rs; try { rs = sh.cssRules; } catch(e) { return; } if (!rs) return;
      try { walk(rs, acc); } catch(e) {}
    });
    return acc.join("\n");
  }
  function save(force){
    try {
      if (W.__g1216 && !W.__g1216.done) return;          // 그림자가 떠 있는 동안엔 안 적음
      if (W.__safe) return;                              // 🛟 12/17 안전 모드(지난번 보던 중 꺼짐 · early.js) 동안엔 그림자 화면을 안 적음
      var m = main(); if (!m || !onToday() || !ready(m)) return;
      var pb = m.querySelector(".pb3"); if (!pb || pb.getBoundingClientRect().height < 40) return;   // 주문서가 자리 잡기 전(그리는 중간)은 안 적음
      if (!force && Date.now() - lastSave < 90000) return;
      var P = pick(m); if (!P.keep.length || P.html.length > 400000) return;
      if (!cssCache || Date.now() - cssAt > CSSAGE) { cssCache = collectCSS(m, P.keep); cssAt = Date.now(); }
      var ha = [].map.call(D.documentElement.attributes, function(a){ return [a.name, a.value]; }).filter(function(a){ return a[0] !== "style" && a[0] !== "lang"; });
      var lk = D.querySelector('link[href^="plus.css"]');
      var ma = [].map.call(m.attributes, function(a){ return [a.name, a.value]; }).filter(function(a){ return a[0] !== "id"; });
      var s = {t: Date.now(), pc: lk ? lk.getAttribute("href") : "", ha: ha, ma: ma, h: P.html, css: cssCache};
      try { localStorage.setItem(KEY, JSON.stringify(s)); }
      catch(e){ try { localStorage.removeItem(KEY); } catch(x) {} }   // 자리가 없으면 그림자는 포기(다른 저장을 밀어내지 않음)
      lastSave = Date.now();
    } catch(e) {}
  }
  function watchQuiet(){
    var m = main(); if (!m || mo) return;
    try { mo = new MutationObserver(function(){ clearTimeout(quietT); quietT = setTimeout(function(){ save(false); }, 2500); }); mo.observe(m, {childList: true, subtree: true, characterData: true}); } catch(e) {}
  }
  D.addEventListener("visibilitychange", function(){ if (D.hidden) save(true); });
  W.addEventListener("pagehide", function(){ save(true); });

  /* ---------- ② 교체 + 반짝 ---------- */
  function cls(el){ return el && typeof el.className === "string" ? (el.className.split(" ")[0] || "") : ""; }
  function leaves(root){   // 자리 이름 = 가장 가까운 id 칸 | 부모 칸 이름 | 자기 태그.칸 이름 | 같은 이름 중 몇 번째(보이는 것만 셈)
    var out = {}, list = root.querySelectorAll("*"), cnt = {};
    for (var i = 0; i < list.length && i < 8000; i++){
      var el = list[i]; if (el.children.length || (el.classList && el.classList.contains("ez-term"))) continue;   // 쉬운 말 밑줄(ez-term)은 늦게 붙어서 셈에서 뺌
      var t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 48 || !/\d/.test(t)) continue;
      if (!el.getClientRects().length) continue;
      var p = el.parentElement, id = ""; while (p && p !== root){ if (p.id){ id = p.id; break; } p = p.parentElement; }
      var k = id + "|" + cls(el.parentElement) + "|" + el.tagName + "." + cls(el);
      cnt[k] = (cnt[k] || 0) + 1; out[k + "#" + cnt[k]] = {el: el, t: t};
    }
    return out;
  }
  function shape(t){ return t.replace(/[0-9.,%+\-−~·:]/g, "").replace(/\s+/g, ""); }
  function swap(){
    var g = W.__g1216; if (!g || g.done) return;
    var m = main(), gm = g.sh && g.sh.getElementById("main"), y = W.scrollY, fl = [];
    try {
      var a = gm ? leaves(gm) : {};
      if (W.__g1216off) __g1216off();
      var b = leaves(m), vh = W.innerHeight;
      Object.keys(b).forEach(function(k){
        if (!a[k] || a[k].t === b[k].t) return;
        if (shape(a[k].t) !== shape(b[k].t)) return;   // 숫자만 다르고 글은 같은 자리만(다른 카드가 그 자리에 온 것은 반짝 안 함)
        var r = b[k].el.getBoundingClientRect(); if (r.height === 0 || r.bottom < 0 || r.top > vh * 1.5) return;
        fl.push(b[k].el);
      });
      if (fl.length && fl.length <= 30) fl.forEach(function(el){ el.classList.remove("g1216f"); void el.offsetWidth; el.classList.add("g1216f"); setTimeout(function(){ el.classList.remove("g1216f"); }, 1400); });
      if (Math.abs(W.scrollY - y) > 2) W.scrollTo(0, y);
      W.__g1216n.dk = [Object.keys(a).length, Object.keys(b).length, Object.keys(b).filter(function(k){ return a[k]; }).length];
      W.__g1216n.flash = fl.length; W.__g1216n.swapMs = Date.now() - g.t0;
      try { if (qmo) qmo.disconnect(); } catch(e) {}
    } catch(e) { if (W.__g1216off) __g1216off(); }
  }
  var t0 = Date.now(), rq = 0, qt = null, qmo = null;
  (function wait(){
    var m = main(), g = W.__g1216;
    if (ready(m)){
      W.__g1216ready = 1;
      watchQuiet();
      if (g && !g.done){
        /* 진짜 화면이 「다 됐다」 = 주문서가 실제로 보이고 · 받는 중인 자료가 없고 0.5초 조용 (또는 1.5초 조용) · 늦어도 10초 */
        if (!qmo){ var lastMut = Date.now(), t1 = Date.now();
          qmo = new MutationObserver(function(){ lastMut = Date.now(); }); qmo.observe(m, {childList: true, subtree: true, characterData: true});
          var pt = null, ps = 0, gk = null, vh = W.innerHeight;
          try { var gm0 = g.sh.getElementById("main"), L0 = leaves(gm0); gk = Object.keys(L0).filter(function(k){ var r0 = L0[k].el.getBoundingClientRect(); return r0.top < vh && r0.bottom > 0; }); } catch(e) { gk = null; }
          (function chk(){ var gg = W.__g1216; if (!gg || gg.done) return;
            /* 첫 화면 몫만 보면 됨: ① 주문서가 첫 화면 안에 자리 잡고(높이 40 넘음) 0.2초 안 움직임
               ② 그림자 첫 화면의 숫자 자리 60% 이상이 진짜 화면 첫 화면에도 있음(그리는 중간 모양으로 바뀌는 것 막기)
               — 날이 바뀌어 모양이 달라졌으면 ①만 0.8초 버티면 교체 · 늦어도 10초 */
            var pb = m.querySelector(".pb3"), r = pb && pb.getBoundingClientRect(), top = r && r.height > 40 && r.top < vh ? Math.round(r.top) : null;
            if (top !== null && top === pt) ps++; else ps = 0; pt = top;
            var like = true;
            if (ps >= 2 && ps < 8 && gk && gk.length >= 5){ var L1 = leaves(m), hit = 0;
              gk.forEach(function(k){ var x = L1[k]; if (x){ var r1 = x.el.getBoundingClientRect(); if (r1.top < vh * 1.2 && r1.bottom > 0) hit++; } });
              like = hit >= gk.length * 0.6; W.__g1216n.lk = [hit, gk.length]; }
            if ((ps >= 2 && like) || ps >= 8 || Date.now() - t1 > 4000) return swap();   // ⚡ 12/17 늦어도 10→4초
            setTimeout(chk, 100); })(); }
        return;
      }
      setTimeout(function(){ save(true); }, 3000);
      return;
    }
    if (g && !g.done && !onToday()){ if (W.__g1216off) __g1216off(); }
    if (Date.now() - t0 < 25000) setTimeout(wait, 120);
  })();
  /* 그림자를 걷은 뒤 첫 저장(3초 조용 · 그 뒤엔 바뀔 때마다 90초에 한 번 · 앱을 떠날 때 한 번) */
  var iv = setInterval(function(){ var g = W.__g1216; if (g && !g.done) return; if (W.__g1216ready){ clearInterval(iv); setTimeout(function(){ save(true); }, 3000); } }, 500);
  /* 🏠 이 아닌 탭에서 열었다가 나중에 🏠 로 오면 그때 저장 시작 */
  setInterval(function(){ if (!mo && ready(main()) && onToday()){ W.__g1216ready = 1; watchQuiet(); save(false); } }, 5000);
})();
;
__bk(100);
/* ======== ux1218.js ======== */
/* 🤔 12/18 A12/18-1 「왜 하필 +3.2% 오른 날 팔아요? — 주문마다 '틀리면 얼마'까지 먼저 말하는 한 장」 (사용자 12/18 「네 추천대로」)
   🏠 🧾 오늘의 주문서 「늘릴 곳·줄일 곳」 시장 줄 끝 「왜? ›」 → 아래에서 올라오는 창: 선 그림 + ① 왜 오늘 ② 틀리면 ③ 맞으면 + (있을 때만) 과거 기록.
   문장이 준비된 주문에만 단추가 붙음 — 판정 종가·선 숫자가 그 규칙과 실제로 맞을 때만:
     A) 미국 → 0%  : say.json markets 의 us.stage = down_all (11/24 규칙 ② 「20일선 위로 반등 · 200일선 아래」)
     B) 「50일선 위면 주식 · 아래면 현금」 시장(bear.json analog.k = a50 · 지금 몫이 주문과 같을 때)의 0% ↔ 100%
     그 밖(미국 절반·복귀, 코스닥 나눠 담기 등)은 단추 없음 — 틀린 까닭을 말하지 않으려고.
   자료: pb_today.json orders·hist(종가 → 20·50·200일선을 그 자리에서 계산) · say.json facts·markets · bear.json. 새 판정 없음.
   과거 기록: 11/23 검증 문서 「뒤늦게 팔아도 되나」 나. 모든 지수 27번 · 「20일선 위로 반등할 때 팔고 같은 규칙」 줄 그대로.
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py */
(function(){
  var D = document, RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nikkei: "닛케이", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크", sox: "미 반도체"};
  var PB = null, SY = null, BR = null, AT = 0, LOADING = false, CUR = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function sg(v, d){ var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function pc(v){ var a = Math.abs(v); return (a < 0.05 ? a.toFixed(2) : a.toFixed(1)) + "%"; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function won(man){ var w = Math.round(Math.abs(man) * 10) * 1000, a = Math.floor(w / 10000), b = (w % 10000) / 1000; return w < 1000 ? "천원 아래" : (a ? a.toLocaleString("en-US") + "만" : "") + (b ? (a ? " " : "") + b + "천" : "") + "원"; }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / ttl);
    return (window.getJSON ? getJSON(q, {ttl: ttl}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function load(){
    if (LOADING || (PB && SY && Date.now() - AT < 300000)) return; LOADING = true;
    Promise.all([gj("archive/x/pb_today.json", 300000), gj(RM + "say.json", 120000), gj(RM + "bear.json", 120000)]).then(function(r){
      LOADING = false; AT = Date.now(); PB = r[0] || PB; SY = r[1] || SY; BR = r[2] || BR; deco();
    });
  }

  /* 주문 하나 → 그림·문장 재료. 규칙과 숫자가 안 맞으면 null(단추 없음) */
  function model(k, from, to){
    if (!PB || !SY || !SY.facts) return null;
    var bm = BR ? (BR.markets || []).concat(Array.isArray(BR.more) ? BR.more : []).filter(function(x){ return x.key === k; })[0] : null;
    var H = PB.hist && PB.hist[k], all = (H && H.c) || [], d = (H && H.d) || [], day = SY.asof || (PB.orders && PB.orders.asof), F0 = SY.facts[k], F, c = [], gap = false, i;
    if (from === to || !day) return null;
    /* 판정 날까지의 종가만 — bear.json 은 앱이 장중 값으로 덧씌우므로 「종가」로 쓰지 않음 */
    i = d.lastIndexOf(day); gap = i < 0;
    if (gap) for (var j = d.length - 1; j >= 0; j--) if (d[j] < day){ i = j; break; }
    if (i >= 0) c = all.slice(0, all.length - d.length + i + 1);
    if (F0 && F0.asof === day && F0.close){
      F = F0;
      if (gap && c.length) c = c.concat([F.close]);              // 종가 모음에 그날이 빠졌으면(12/17 코스피) 판정 종가로 채움
      if (c.length && Math.abs(c[c.length - 1] / F.close - 1) > 0.002) c = [];   // 판정 종가와 안 맞는 자료면 그림을 안 그림
    } else if (!gap && c.length >= 50){ F = {close: c[c.length - 1], m50: c.slice(-50).reduce(function(x, y){ return x + y; }, 0) / 50, asof: day}; }
    else return null;
    var M = {k: k, nm: NM[k] || k, from: from, to: to, asof: F.asof, close: F.close, c: c, chg: !gap && c.length > 1 ? (c[c.length - 1] / c[c.length - 2] - 1) * 100 : null};
    var amt = Math.abs(to - from);   // 100만원이면 몇 만원
    if (k === "sp500"){
      var um = (SY.markets || []).filter(function(x){ return x.key === "us"; })[0];
      if (to !== 0 || !um || um.stage !== "down_all" || um.share !== 0 || !(F.close > F.m20 && F.close < F.m200)) return null;
      var back = F.m200;
      M.lines = [{n: 20, v: F.m20, t: "20일선"}, {n: 200, v: back, t: "장기 평균선"}]; M.back = back;
      M.loss = amt * (back / F.close - 1);
      M.why = "빠져서가 아니라 <b>반등해서</b> 나온 주문이에요. 장기 평균선 아래에서 20일선 " + n0(F.m20) + "을 " + pc((F.close / F.m20 - 1) * 100) + " 넘어 마감하면, 남은 몫을 줄이기로 미리 정해 뒀어요.";
      M.bad = "장기 평균선 " + n0(back) + "(" + sg((back / F.close - 1) * 100) + ") 위로 3일 올라서면 다시 사요. 그 값에 되사면 " + amt + "만원당";
      M.badn = "약 " + won(M.loss) + " 손해"; M.badx = "3일을 확인하고 사기 때문에 더 커질 수 있어요";
      M.ok = "더 빠지는 동안 " + amt + "만원은 안 흔들려요. 단, <b>판 값 " + n0(F.close) + "보다 싸게 되사야</b> 진짜 이득이에요.";
      M.past = {n: 27, win: 16, a: "+31.7%", aw: "−54%", b: "+20.5%", bw: "−74%"};
      return M;
    }
    if (!bm || !bm.analog || bm.analog.k !== "a50" || 100 - (+bm.cash) !== to || !F.m50) return null;
    var sell = to === 0 && from === 100 && F.close < F.m50, buy = to === 100 && from === 0 && F.close > F.m50;
    if (!sell && !buy) return null;
    M.lines = [{n: 50, v: F.m50, t: "50일선"}]; M.back = F.m50; M.buy = buy;
    M.loss = amt * Math.abs(F.m50 / F.close - 1);
    var dd = pc((F.close / F.m50 - 1) * 100);
    if (sell){
      M.why = "50일선 " + n0(F.m50) + " <b>아래로 " + dd + "</b> 내려와 마감했어요. 이 시장은 그 선 아래면 현금으로 쉬기로 미리 정해 뒀어요.";
      M.bad = "곧바로 50일선 위로 되돌아와 되사면 " + amt + "만원당"; M.badn = "약 " + won(M.loss) + " 손해"; M.badx = "선 근처에서 오르내리면 여러 번 겹칠 수 있어요";
      M.ok = "더 빠지는 동안 " + amt + "만원은 안 흔들려요. 단, <b>판 값 " + n0(F.close) + "보다 싸게 되사야</b> 진짜 이득이에요.";
    } else {
      M.why = "50일선 " + n0(F.m50) + " <b>위로 " + dd + "</b> 올라와 마감했어요. 이 시장은 그 선 위면 주식을 담기로 미리 정해 뒀어요.";
      M.bad = "곧바로 50일선 아래로 되밀려 다시 팔면 " + amt + "만원당"; M.badn = "약 " + won(M.loss) + " 손해"; M.badx = "그날 크게 빠지면 더 커질 수 있어요";
      M.ok = "선 위에 머무는 동안 오르는 몫을 " + amt + "만원만큼 같이 가져가요.";
    }
    return M;
  }
  function title(M){
    var up = M.to > M.from, act = up ? "늘려요" : "줄여요";
    if (M.chg != null && !up && M.chg >= 1) return "왜 하필 " + sg(M.chg) + " 오른 날 " + act + "?";
    if (M.chg != null && up && M.chg <= -1) return "왜 하필 " + sg(M.chg) + " 내린 날 " + act + "?";
    return "왜 오늘 " + act + "?";
  }

  /* 그림 — 최근 60거래일 종가 + 선(그날그날 평균) + 오늘 점 + 되사는 선까지 화살표 */
  function chart(M){
    var N = 60, c = M.c; if (c.length < N + 1) return "";
    var W = 350, Hh = 190, L = 6, R = 138, T = 14, B = 18, s = c.slice(-N), i, j;
    var ls = M.lines.map(function(l){ if (c.length < N + l.n) return null; var a = []; for (i = c.length - N; i < c.length; i++){ var t = 0; for (j = i - l.n + 1; j <= i; j++) t += c[j]; a.push(t / l.n); } return a; });
    var v = s.concat.apply(s, ls.filter(Boolean)).concat(M.lines.map(function(l){ return l.v; })), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), p = (hi - lo) * 0.06 || 1; lo -= p; hi += p;
    function x(i){ return L + i / (N - 1) * (W - L - R); } function y(q){ return T + (hi - q) / (hi - lo) * (Hh - T - B); }
    function path(a){ return a.map(function(q, i){ return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(q).toFixed(1); }).join(""); }
    var xe = x(N - 1), ye = y(M.close), yb = y(M.back), h = '<svg class="wy-g" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + e(M.nm + " 최근 60거래일과 " + M.lines.map(function(l){ return l.t + " " + n0(l.v); }).join(", ") + ", 판정 종가 " + n0(M.close)) + '">';
    /* 오른쪽 글씨가 겹치지 않게 15px 이상 띄움 */
    var lab = M.lines.map(function(l, i){ return {y: y(l.v), v: l.v, t: l.t, c: "l" + i}; }).concat([{y: ye, v: M.close, t: "그날 종가", c: "now"}]).sort(function(a, b){ return a.y - b.y; });
    for (i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 20) lab[i].y = lab[i - 1].y + 20;
    var over = lab[lab.length - 1].y - (Hh - 16); if (over > 0) lab.forEach(function(q){ q.y -= over; });
    ls.forEach(function(a, i){ if (a) h += '<path class="wy-m l' + i + '" d="' + path(a) + '"/>'; });
    h += '<path class="wy-p" d="' + path(s) + '"/>';
    if (Math.abs(yb - ye) > 12){ var dir = yb < ye ? 1 : -1, xa = xe + 9; h += '<path class="wy-a" d="M' + xa + ' ' + (ye - dir * 5) + 'L' + xa + ' ' + (yb + dir * 2) + 'M' + (xa - 4) + ' ' + (yb + dir * 8) + 'L' + xa + ' ' + (yb + dir * 2) + 'L' + (xa + 4) + ' ' + (yb + dir * 8) + '"/>'; }
    h += '<circle class="wy-o" cx="' + xe + '" cy="' + ye + '" r="5"/>';
    lab.forEach(function(q){ h += '<text class="wy-x ' + q.c + '" x="' + (W - R + 17) + '" y="' + (q.y + 4).toFixed(1) + '">' + e(q.t) + ' <tspan class="wy-v">' + n0(q.v) + '</tspan></text>'; });
    return h + '<text class="wy-x" x="' + L + '" y="' + (Hh - 3) + '">최근 60거래일</text></svg>';
  }
  function body(M){
    var h = '<h3 class="wy-h">' + e(title(M)) + '</h3><p class="wy-s">' + e(M.k === "sp500" ? "미국 주식" : M.nm + " 주식") + ' ' + M.from + '% → ' + M.to + '% · ' + md(M.asof) + ' 종가 판정</p>' + chart(M) +
      '<div class="wy-c"><i>왜 오늘</i><p>' + M.why + '</p></div>' +
      '<div class="wy-c bad"><i>틀리면</i><p>' + M.bad + ' <b>' + M.badn + '</b>.<small>' + M.badx + '</small></p></div>' +
      '<div class="wy-c ok"><i>맞으면</i><p>' + M.ok + '</p></div>';
    if (M.past){ var P = M.past;
      h += '<div class="wy-ps"><p><b>과거 ' + P.n + '번 중 ' + P.win + '번 나았고, ' + (P.n - P.win) + '번은 그냥 들고 있는 게 나았어요</b></p><div class="wy-bar" aria-hidden="true"><u style="flex:' + P.win + '">' + P.win + '</u><s style="flex:' + (P.n - P.win) + '">' + (P.n - P.win) + '</s></div>' +
        '<table><tr><th>그 뒤 2년</th><th>평균</th><th>가장 나빴던 때</th></tr><tr><td>반등 날 팔고 규칙대로</td><td>' + P.a + '</td><td>' + P.aw + '</td></tr><tr><td>그냥 보유</td><td>' + P.b + '</td><td>' + P.bw + '</td></tr></table>' +
        '<p class="wy-n">여러 나라 지수 · 크게 오른 뒤 장기 평균선보다 6% 넘게 내려갔던 때들이에요. 이번과 똑같지는 않고, 그중 미국은 4번뿐이에요.</p></div>'; }
    return h + '<button type="button" class="wy-go">📨 고객에게 이 설명 보내기</button><p class="wy-n">미리 정한 규칙의 설명이에요 · 세금·비용·환율 뺀 어림 · 선은 날마다 조금씩 움직여요 · 과거가 앞날을 보장하지 않아요</p>';
  }
  function plain(s){ return s.replace(/<[^>]+>/g, ""); }
  function text(M){
    var t = [title(M), (M.k === "sp500" ? "미국 주식" : M.nm + " 주식") + " " + M.from + "% → " + M.to + "% (" + md(M.asof) + " 종가 판정)", "", "· 왜 오늘: " + plain(M.why), "· 틀리면: " + M.bad + " " + M.badn + ". " + M.badx + ".", "· 맞으면: " + plain(M.ok)];
    if (M.past) t.push("· 과거: 비슷한 " + M.past.n + "번 중 " + M.past.win + "번 나았고 " + (M.past.n - M.past.win) + "번은 그냥 보유가 나았어요(여러 나라 지수 · 이번과 똑같지는 않음).");
    t.push("", "※ 미리 정한 규칙의 설명이며 매수·매도 권유가 아닙니다 · 세금·비용·환율 뺀 어림 · 과거가 앞날을 보장하지 않습니다");
    return t.join("\n").replace("장기 평균선", "장기 평균선(200일선)");
  }
  function open(k, f, t){
    var M = model(k, f, t); if (!M) return;
    try { if (window.navPush) navPush({t: "go", key: window.cur, id: window.curDate}); } catch(x) {}
    if (window.closeSheet) closeSheet();
    CUR = M;
    var sh = D.createElement("div"); sh.id = "sheet";
    sh.innerHTML = '<div class="sh-top"><button aria-label="닫기" class="sh-x" onclick="goBack()">✕</button><b>🤔 이 주문, 왜?</b></div><div class="sh-body"><div class="wy-root no-clp">' + body(M) + '</div></div>';
    D.body.appendChild(sh); D.body.classList.add("sheet-open"); try { updBack(); } catch(x) {}
  }
  D.addEventListener("click", function(ev){
    var q = ev.target.closest; if (!q) return;
    var b = ev.target.closest(".wy-b"); if (b){ ev.preventDefault(); ev.stopPropagation(); open(b.getAttribute("data-k"), +b.getAttribute("data-f"), +b.getAttribute("data-t")); return; }
    if (!ev.target.closest(".wy-go") || !CUR) return;
    var t = text(CUR);
    function copy(){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ try { (window.toast || function(){})("📋 복사했어요 — 카톡에 붙여 넣으세요"); } catch(x) {} }).catch(function(){}); }
    if (navigator.share) navigator.share({text: t}).catch(function(x){ if (x && x.name !== "AbortError") copy(); }); else copy();
  });

  /* 주문서 바뀐 줄에 「왜? ›」 — pb1207.js 가 다시 그려도 다시 붙음 · 화면 글(시장 이름·몫)과 같은 주문만 */
  var KEY = {"미국": "sp500"}; Object.keys(NM).forEach(function(k){ if (k !== "sp500") KEY[NM[k]] = k; });
  function deco(){
    var em = D.querySelectorAll(".pb-or .pb-ol.up em, .pb-or .pb-ol.dn em"); if (!em.length) return;
    if (!PB || !SY){ load(); return; }
    [].forEach.call(em, function(x){
      if (x.nextElementSibling && x.nextElementSibling.className === "wy-b") return;
      var nb = x.previousElementSibling, tx = x.previousSibling, m = /주식\s*(\d+)%\s*→\s*(\d+)%/.exec(tx ? tx.textContent : ""), k = nb && KEY[(nb.textContent || "").trim()];
      if (!m || !k || !model(k, +m[1], +m[2])) return;
      var b = D.createElement("button"); b.type = "button"; b.className = "wy-b"; b.textContent = "왜? ›"; b.setAttribute("aria-label", (nb.textContent || "") + " 주문, 왜 오늘인지 보기");
      b.setAttribute("data-k", k); b.setAttribute("data-f", m[1]); b.setAttribute("data-t", m[2]);
      x.parentNode.insertBefore(b, x.nextSibling);
    });
  }
  var tm = 0;
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; deco(); }, 150); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("DOMContentLoaded", deco);
  D.addEventListener("visibilitychange", function(){ if (!D.hidden && D.querySelector(".pb-or")) load(); });

  var st = D.createElement("style");
  st.textContent =
    ".wy-b{display:inline-block;margin:2px 0 2px 8px;padding:6px 12px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--text,inherit);font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}" +
    ".wy-root{padding-bottom:28px}.wy-h{margin:4px 0 2px;font-size:21px;font-weight:900;line-height:1.3;word-break:keep-all}.wy-s{margin:0 0 8px;font-size:13px;color:var(--sub)}" +
    ".wy-g{display:block;width:100%;max-width:520px;height:auto;margin:0 auto 10px}.wy-g path{fill:none}.wy-p{stroke:var(--text);stroke-width:2;stroke-linejoin:round}.wy-m{stroke-width:1.6}.wy-m.l0{stroke:#f59e0b}.wy-m.l1{stroke:#8b7cf6}.wy-a{stroke:var(--sub);stroke-width:1.5}.wy-o{fill:var(--acc);stroke:var(--panel);stroke-width:2}" +
    ".wy-g .wy-x{font-size:11.5px!important;fill:var(--sub)!important}.wy-g .wy-v{font-size:12px!important;font-weight:800}.wy-g .wy-x.now{fill:var(--text)!important}.wy-g .wy-x.l0{fill:#d98a06!important}.wy-g .wy-x.l1{fill:#8b7cf6!important}" +
    ".wy-c{display:flex;gap:10px;padding:11px 0;border-top:1px solid var(--line)}.wy-c>i{flex:0 0 52px;font-style:normal;font-size:13px;font-weight:900;padding-top:1px}.wy-c p{margin:0;font-size:14.5px;line-height:1.55;word-break:keep-all}.wy-c small{display:block;font-size:12px;color:var(--sub)}" +
    ".wy-ps{margin:4px 0 12px;padding:11px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--line)}.wy-ps p{margin:0;font-size:13.5px;line-height:1.5;word-break:keep-all}.wy-bar{display:flex;gap:2px;margin:8px 0}.wy-bar u,.wy-bar s{text-decoration:none;text-align:center;font-size:12px;font-weight:800;line-height:22px;color:#fff;background:var(--acc);border-radius:6px 0 0 6px}.wy-bar s{background:#6b7280;border-radius:0 6px 6px 0}" +
    ".wy-ps table{width:100%;border-collapse:collapse;font-size:12.5px;margin:0 0 6px}.wy-ps th{font-weight:600;color:var(--sub);text-align:right;padding:3px 0}.wy-ps td{text-align:right;padding:4px 0;border-top:1px solid var(--line);font-weight:700}.wy-ps th:first-child,.wy-ps td:first-child{text-align:left;font-weight:600}" +
    ".wy-go{display:block;width:100%;padding:13px;border:0;border-radius:12px;background:var(--acc);color:#fff;font-size:15px;font-weight:800;cursor:pointer}.wy-root .wy-n{margin:8px 0 0;font-size:11.5px;color:var(--sub);line-height:1.5}";
  D.head.appendChild(st);
})();
;
__bk(101);
/* ======== ux1221.js ======== */
/* 🚥 12/21 A12/21-1 「종목리포트 첫 줄 = 홈 깔때기의 결론 한 문장」 (사용자 12/21 「ㅇㅇ 네 뜻대로 진행」)
   종목리포트 맨 위 「지금은 관망·주목·진입 후보」 줄(plus3.js verdictCard .vd — 국면·52주·목표가 점수)을 **바꿔 끼움**(줄 추가 없음).
   홈 🔻 새 돈이면과 같은 순서·같은 말: ① 그 종목 시장의 규칙 주식 몫(say.js __ezE.grid 그대로) → ② 업종 20일 순위(pb1207.js __fnSecOf · 깔때기와 같은 자)
   → ③ 종목 신호(pick.js 👀 ☕ 컵·🪃 바닥 반등 후보 그대로). 시장 문이 닫혀 있으면 결론부터 「규칙상 지금 새로 안 삼」.
   13곳 규칙 밖 시장(유럽·대만 등)·ETF 는 「규칙 없음」/ 손대지 않음. 새 판정·새 계산 없음.
   줄을 누르면 🏠 오늘 🔻 새 돈이면으로(누른 횟수 = 「종목리포트 · 🚥 …」 로 집계 → 효과는 이 횟수로 잼).
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (pb1207.js 의 __fnSecOf 는 남아도 무해) */
(function(){
  var D = document, CUR = null;
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국", nikkei: "닛케이", hsi: "항셍", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판"};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function keyOf(c){
    c = String(c || "").toUpperCase();
    if (/\.KS$/.test(c)) return "kospi"; if (/\.KQ$/.test(c)) return "kosdaq"; if (/\.T$/.test(c)) return "nikkei"; if (/\.HK$/.test(c)) return "hsi";
    if (/\.SS$/.test(c)) return /^688/.test(c) ? "star50" : "shanghai"; if (/\.SZ$/.test(c)) return /^30[01]/.test(c) ? "chinext" : "shenzhen";
    return /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "sp500" : null;   // 점 꼬리가 다른 시장(.L·.DE·.TW 등)은 규칙 밖
  }
  function nk(c){ c = String(c || "").toUpperCase(); var m = /^(\d{6})(\.K[SQ])?$/.exec(c); return m ? m[1] : c; }
  function isEtf(sym){ try { return (window.OPIDX || []).some(function(x){ return x.sym === sym && x.etf; }); } catch(x) { return false; } }
  function grid(){
    try { if (window.__ezE && __ezE.grid && __ezE.grid.length) return Promise.resolve(__ezE.grid); } catch(x) {}
    return (window.__sayModel ? __sayModel() : Promise.resolve(null)).then(function(M){ return M && M.easy && M.easy.grid || null; }).catch(function(){ return null; });
  }
  function secOf(sym, k){
    if (!window.__fnSecOf || (k !== "kospi" && k !== "kosdaq" && k !== "sp500")) return Promise.resolve(null);
    return __fnSecOf(k === "sp500" ? sym : nk(sym), k === "sp500").catch(function(){ return null; });
  }
  function sigOf(sym){
    var p = window.__pickLoad ? Promise.resolve(__pickLoad()).catch(function(){ return null; }) : Promise.resolve(null);
    return p.then(function(){
      var c = nk(sym), C = window.__pickCups ? __pickCups() : null, B = window.__pickBottom ? __pickBottom() : null;
      var cu = C && C.list ? C.list.filter(function(x){ return nk(x.code) === c; })[0] : null;
      if (cu) return cu.fail ? {t: "❌ 컵 돌파 실패(" + (cu.failTxt || "기준가 아래") + ")", pos: false} : {t: "☕ 컵 " + (cu.ath ? "사상최고가 " : "") + "돌파 " + md(cu.brkday), pos: true};
      var bt = B && B.c ? B.c.filter(function(x){ return nk(x.code) === c; })[0] : null;
      if (bt) return {t: "🪃 바닥 반등 후보", pos: true};
      return {t: "종목 신호 없음", pos: false};
    });
  }

  function build(sym){
    var k = keyOf(sym);
    return Promise.all([grid(), secOf(sym, k), sigOf(sym)]).then(function(r){
      var G = r[0] || [], sec = r[1], sig = r[2] || {t: "", pos: false};
      var g = k ? G.filter(function(x){ return x.key === k; })[0] : null, sh = g ? g.share : null, nm = NM[k] || "";
      var ic, h, s = "";
      if (!g || sh == null){ ic = "⚪"; h = "규칙 없음 — 앱 규칙(13곳 지수) 밖 시장"; s = "시장 판정이 없어 아래 업종·종목 사실만 참고"; }
      else if (sh <= 0){
        ic = "🔴"; h = "규칙상 지금 새로 안 삼";
        s = nm + " 주식 0%" + (g.line && g.dist != null ? (g.dist <= 0.05 ? " · 다시 사는 선 " + n0(g.line) + "을 넘음 — 종가로 확인되면 " + (g.nxt != null ? g.nxt : 100) + "%" : " · 다시 사는 선 " + n0(g.line) + "까지 " + g.dist.toFixed(1) + "% 남음") : "");
      } else if (sh < 100){
        ic = "🟡"; h = nm + " 주식 " + sh + "% 담는 중";
        s = g.line && g.dist != null ? "다 담는 선 " + n0(g.line) + "까지 " + Math.max(0, g.dist).toFixed(1) + "%" : "규칙대로 일부만 담아요";
      } else {
        ic = "🟢"; h = nm + " 주식 100% 담는 중";
        s = g.ddn != null && g.line ? "줄이는 선 " + n0(g.line) + "까지 " + g.ddn.toFixed(1) + "%" : "규칙대로 다 담아요";
      }
      if (k === "sp500" && sec && sec.semi){ var sx = G.filter(function(x){ return x.key === "sox"; })[0]; if (sx && sx.share != null && sx.share !== sh) s += " · 미 반도체 지수는 주식 " + sx.share + "%"; }
      var t = [];
      if (sec && sec.name && sec.rank) t.push("업종 " + sec.name + " 20일 " + sec.rank + "/" + sec.n + "위" + (sec.hot ? " 🔥센 업종" : ""));
      if (sec && sec.theme) t.push("🔥테마 " + sec.theme);
      if (sig.t) t.push(sig.t + (sig.pos && sh === 0 ? " — 시장이 열리면 볼 것" : ""));
      return {ic: ic, h: h, s: s, t: t.join(" · ")};
    });
  }

  function paint(sym, el, M){
    if (CUR !== sym || !el.isConnected) return;
    var ic = el.querySelector(".vd-i"), body = ic && ic.nextElementSibling; if (!ic || !body) return;
    ic.textContent = M.ic;
    var b = D.createElement("button"); b.type = "button"; b.className = "fn21"; b.setAttribute("data-fn21", "1");
    b.innerHTML = '<b>🚥 ' + e(M.h) + '</b>' + (M.s ? '<small>' + e(M.s) + '</small>' : '') + (M.t ? '<small class="fn21-t">' + e(M.t) + ' <i aria-hidden="true">›</i></small>' : '') +
      '<small class="fn21-n">🔻 새 돈이면과 같은 순서(시장 → 업종 → 종목) · 매수 추천 아님</small>';
    body.replaceWith(b); el.setAttribute("data-fn21", sym);
  }
  function watch(sym){
    var t0 = Date.now(), M = null, busy = false;
    build(sym).then(function(m){ M = m; }).catch(function(){ M = false; });
    (function f(){
      if (CUR !== sym || M === false) return;
      var el = D.querySelector("#opsig .vd");
      if (el && M && el.getAttribute("data-fn21") !== sym){ paint(sym, el, M); return; }
      if (Date.now() - t0 < 20000) setTimeout(f, 250);
    })();
  }
  var OLD = window.sigBadges;
  if (typeof OLD === "function") window.sigBadges = function(sym){
    var p = OLD.apply(this, arguments);
    try { if (sym && !isEtf(sym)){ CUR = sym; watch(sym); } else CUR = null; } catch(x) {}
    return p;
  };
  D.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest("[data-fn21]"); if (!b || b.tagName !== "BUTTON") return;
    ev.stopPropagation();
    try { go("home"); } catch(x) { return; }
    var t0 = Date.now();
    (function f(){
      var o = D.querySelector('[data-pbopen="f"]');
      if (o){ if (!o.classList.contains("on")) o.click(); setTimeout(function(){ var x = D.querySelector('[data-pbopen="f"]'); if (x) x.scrollIntoView({behavior: "smooth", block: "start"}); }, 250); return; }
      if (Date.now() - t0 < 6000) setTimeout(f, 200);
    })();
  });
  var css = D.createElement("style");
  css.textContent = ".vd[data-fn21]{flex-wrap:wrap;align-items:flex-start}.vd[data-fn21]>.vd-i{font-size:22px;margin-top:2px}.vd[data-fn21]>.fn21{flex:1 1 calc(100% - 44px)}.vd[data-fn21]>:last-child:not(.fn21){margin-left:34px}" +
    ".fn21{display:block;flex:1 1 0;min-width:0;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}" +
    ".fn21 b{display:block;font-size:15px;line-height:1.35;word-break:keep-all}.fn21 small{display:block;color:var(--sub);font-size:12.5px;line-height:1.45;word-break:keep-all}" +
    ".fn21 .fn21-t{color:var(--text,inherit);opacity:.9;margin-top:2px}.fn21 .fn21-t i{font-style:normal;color:var(--acc,#7c9cff);font-weight:800}.fn21 .fn21-n{font-size:11px;opacity:.75;margin-top:2px}";
  D.head.appendChild(css);
})();
;
__bk(102);
/* ======== ux1221b.js ======== */
/* 🔒 12/21 A12/21-2 「잠금 화면 = 오늘의 주문서」 (사용자 12/21 「진행해」)
   ⚙️ 보기 설정 맨 아래 「🔒 잠금 화면」 → 아래에서 올라오는 창: 오늘 그림 미리보기(다 보이게 / 가린 판) · 주소 복사 · 아이폰 단축어 자동화 3단계 안내.
   그림은 서버(GitHub Actions lock.yml · lockshot.py)가 평일 KST 08:20 · 16:15 에 만듦 → archive/lock/{full.jpg, quiet.jpg, band.png, lock.json}
   앱은 그림을 만들지 않음 — 미리보기·안내만. 새 판정 없음 · 매수·매도 권유 아님.
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (그림 만들기는 .github/workflows/lock.yml schedule 지우기) */
(function(){
  var D = document, RAW = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/archive/lock/";
  var KIND = {full: {f: "full.jpg", t: "다 보이게"}, quiet: {f: "quiet.jpg", t: "가린 판 · 고객 앞"}, band: {f: "band.png", t: "띠만 · 내 사진 위에"}};
  var cur = "full", META = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) + (m[3] ? " " + m[3] : "") : ""; }
  function bust(){ return Math.floor(Date.now() / 300000); }
  function meta(){
    return fetch("archive/lock/lock.json?" + bust()).then(function(r){ if (!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
  }
  function steps(){
    var band = cur === "band";
    return '<ol class="lk-st">' +
      '<li><b>단축어</b> 앱 › 아래 <b>자동화</b> › ＋ › <b>특정 시간</b> → <b>08:30</b> · 반복 <b>매주 월~금</b> → <b>즉시 실행</b> 고르고 다음</li>' +
      (band
        ? '<li><b>새로운 빈 단축어</b> → 동작 <b>사진 찾기</b>(앨범 = 미리 만든 「잠금 배경」 · 개수 제한 1) → <b>URL</b>(위 주소 붙여넣기) → <b>URL의 콘텐츠 가져오기</b> → <b>이미지 오버레이</b>(아래 = 사진 · 위치 가운데 · 편집기 표시 끔)</li>' +
          '<li>동작 <b>배경화면 설정</b> → <b>잠금 화면</b>만 · <b>미리보기 표시</b> 끔. 사진은 세로 화면 크기(1179×2556 근처)일 때 띠 크기가 맞아요</li>'
        : '<li><b>새로운 빈 단축어</b> → 동작 <b>URL</b> 추가 → 위 주소 붙여넣기 → 동작 <b>URL의 콘텐츠 가져오기</b> 추가</li>' +
          '<li>동작 <b>배경화면 설정</b> 추가 → <b>잠금 화면</b>만 고르고 <b>미리보기 표시</b> 끄기 → 완료</li>') +
      '<li>같은 자동화를 <b>16:25</b> 로 하나 더(한국 장 마감 판정). 끄고 싶으면 자동화만 끄면 돼요</li></ol>';
  }
  function render(sh){
    var K = KIND[cur], url = RAW + K.f, b = sh.querySelector(".lk-root"); if (!b) return;
    var m = META, info = m ? ("그림 만든 때 " + md(m.at) + " · " + (m.asof ? md(m.asof) + " 종가 판정" : "판정 날짜 없음") + (m.stale ? " · ⚠️ 자료가 묵어서 「앱 열어 확인」 그림" : "")) : "그림 정보를 아직 못 받았어요(처음엔 평일 08:20·16:15 에 생겨요)";
    b.innerHTML =
      '<p class="lk-lead">폰을 켜면 앱을 안 열어도 <b>오늘의 주문서</b>가 잠금 화면 가운데에 보여요. 그림은 평일 <b>08:20 · 16:15</b> 에 새로 만들어지고, 아이폰 <b>단축어 자동화</b>가 받아서 배경화면으로 바꿔요.</p>' +
      '<div class="lk-seg" role="tablist">' + Object.keys(KIND).map(function(k){ return '<button type="button" data-lk="' + k + '" class="' + (k === cur ? "on" : "") + '">' + e(KIND[k].t) + '</button>'; }).join("") + '</div>' +
      '<div class="lk-pv' + (cur === "band" ? " band" : "") + '"><img alt="잠금 화면 그림 미리보기 — ' + e(K.t) + '" src="archive/lock/' + K.f + '?' + bust() + '" onerror="this.parentNode.classList.add(\'none\')"><span>아직 그림이 없어요</span></div>' +
      '<p class="lk-i">' + e(info) + '</p>' +
      (m && m[cur === "quiet" ? "quiet" : "full"] ? '<p class="lk-i">그림 글: ' + e(m[cur === "quiet" ? "quiet" : "full"].join(" / ")) + '</p>' : "") +
      '<div class="lk-u"><code>' + e(url) + '</code><button type="button" class="lk-cp">📋 주소 복사</button></div>' +
      steps() +
      '<p class="lk-n">· 그림 안 「만듦」 시각이 오래됐으면 앱에서 확인하세요(자료를 못 받은 날은 「⚠️ 어제 판정 · 앱 열어 확인」으로 바뀜)<br>· 고객 앞에서 폰을 자주 켜면 <b>가린 판</b>(바뀐 곳 수만)을 쓰세요<br>· 배경화면 설정 동작은 iOS 16 이상 · 참고용, 매수·매도 권유 아님</p>';
  }
  function open(){
    try { if (window.navPush) navPush({t: "go", key: window.cur, id: window.curDate}); } catch(x) {}
    if (window.closeSheet) closeSheet();
    var old = D.getElementById("uiset"); if (old) old.remove();
    var sh = D.createElement("div"); sh.id = "sheet";
    sh.innerHTML = '<div class="sh-top"><button aria-label="닫기" class="sh-x" onclick="goBack()">✕</button><b>🔒 잠금 화면에 오늘의 주문서</b></div><div class="sh-body"><div class="lk-root no-clp"></div></div>';
    D.body.appendChild(sh); D.body.classList.add("sheet-open"); try { updBack(); } catch(x) {}
    render(sh);
    meta().then(function(m){ META = m; if (sh.isConnected) render(sh); });
    sh.addEventListener("click", function(ev){
      var s = ev.target.closest("[data-lk]"); if (s){ cur = s.getAttribute("data-lk"); render(sh); return; }
      var c = ev.target.closest(".lk-cp"); if (!c) return;
      var u = RAW + KIND[cur].f, done = function(){ c.textContent = "✓ 복사됨"; setTimeout(function(){ c.textContent = "📋 주소 복사"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ window.prompt("주소를 길게 눌러 복사하세요", u); });
      else window.prompt("주소를 길게 눌러 복사하세요", u);
    });
  }
  window.__lockOpen = open;
  /* ⚙️ 보기 설정 창(up10.js #uiset)이 생길 때마다 아래 단추 줄에 하나 붙임 */
  function deco(){
    var g = D.querySelector("#uiset .us-go"); if (!g || g.querySelector(".lk-btn")) return;
    var b = D.createElement("button"); b.type = "button"; b.className = "lk-btn"; b.textContent = "🔒 잠금 화면";
    b.onclick = function(ev){ ev.stopPropagation(); open(); };
    g.insertBefore(b, g.firstChild);
  }
  new MutationObserver(function(ms){ for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length){ deco(); return; } }).observe(D.body || D.documentElement, {childList: true});
  var st = D.createElement("style");
  st.textContent =
    ".lk-root{padding:4px 2px 24px;font-size:14px;line-height:1.55;color:var(--text)}" +
    ".lk-lead{margin:0 0 12px}" +
    ".lk-seg{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.lk-seg button{flex:1 1 auto;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:999px;padding:7px 10px;font-size:13px;cursor:pointer}" +
    ".lk-seg button.on{background:var(--text);color:var(--bg,#0b0f17);font-weight:700}" +
    ".lk-pv{position:relative;width:62%;max-width:240px;margin:4px auto 8px;aspect-ratio:1179/2556;border-radius:22px;overflow:hidden;border:1px solid var(--line);background:#06080d}" +
    ".lk-pv.band{background:linear-gradient(160deg,#7a8fa6,#c9b59a 55%,#6d7f6a)}" +
    ".lk-pv img{width:100%;height:100%;object-fit:cover;display:block}.lk-pv span{display:none}" +
    ".lk-pv.none img{display:none}.lk-pv.none span{display:flex;position:absolute;inset:0;align-items:center;justify-content:center;color:#9aa3b6;font-size:13px}" +
    ".lk-i{margin:2px 0;font-size:12.5px;color:var(--sub,#9aa3b6);text-align:center}" +
    ".lk-u{display:flex;gap:6px;align-items:center;margin:12px 0 4px}.lk-u code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}" +
    ".lk-u button,.lk-btn{border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:10px;padding:8px 10px;font-size:13px;white-space:nowrap;cursor:pointer}" +
    ".lk-st{margin:12px 0 8px;padding-left:20px}.lk-st li{margin:0 0 8px}" +
    ".lk-n{margin:8px 0 0;font-size:12.5px;color:var(--sub,#9aa3b6)}";
  (D.head || D.documentElement).appendChild(st);
})();
;
__bk(103);
/* ======== ux1223.js ======== */
/* ⚡🔍 12/23 A12/23-1 「누르는 순간 찾아짐」 — 사용자 「네 추천대로 진행」
   전: 🔍 를 열 때마다 opdata/idx.json(2만7천 종목 · 3MB · 압축 0.8MB)을 새로 받아 2만7천 줄을 모두 다듬어야(norm) 결과가 나옴
       → 폰 흉내(CPU 4배 느림)에서 받기 빼고도 약 1.1초 + 휴대폰 망에서 0.8MB · 앱을 다시 켜면 처음부터.
   후: ① 한 번 다듬은 목록을 이 폰 저장소(IndexedDB · opidx1223)에 날짜와 함께 넣어 둠 → 다음부터는 받지도 다듬지도 않고 바로 꺼냄
       ② 첫 화면이 다 뜬 뒤 쉬는 틈(약 6초 뒤)에 미리 꺼내 둠 → 🔍 를 누르는 순간 이미 준비됨
       ③ 저장한 지 20시간이 넘으면: 일단 저장본으로 바로 쓰고, 뒤에서 새 목록을 받아 조금씩(멈춤 없이) 다듬은 뒤 바꿔 끼움(신규 상장·이름 바뀜 대비)
       ④ 저장소가 없거나 막히면(사생활 모드·사파리가 지움) 예전과 똑같이 받아서 씀
   검색 점수·결과는 예전과 같음(같은 다듬기 · 같은 opSearch).
   끄기: 콘솔 localStorage.setItem("opidx_off","1") (그 폰만) · 완전히: index.html 📦list 에서 ux1223.js 줄 빼고 python3 tools/bundle.py */
(function(){
  if (typeof window.opLoadIdx !== "function" || typeof norm !== "function") return;
  try { if (localStorage.getItem("opidx_off") === "1") return; } catch(z) {}
  var DBN = "opidx1223", STN = "k", KEY = "idx", FMT = 1, TTL = 20 * 3600e3;
  var orig = window.opLoadIdx, P = null, refreshing = false;
  function idb(){
    return new Promise(function(ok, no){
      try {
        var q = indexedDB.open(DBN, 1);
        q.onupgradeneeded = function(){ try { q.result.createObjectStore(STN); } catch(z) {} };
        q.onsuccess = function(){ ok(q.result); };
        q.onerror = q.onblocked = function(){ no(q.error || new Error("idb")); };
      } catch(e) { no(e); }
    });
  }
  function get(){ return idb().then(function(db){ return new Promise(function(ok, no){
    try { var t = db.transaction(STN, "readonly"), r = t.objectStore(STN).get(KEY);
      r.onsuccess = function(){ ok(r.result || null); db.close(); }; r.onerror = function(){ no(r.error); db.close(); }; } catch(e) { no(e); } }); }); }
  function put(v){ return idb().then(function(db){ return new Promise(function(ok){
    try { var t = db.transaction(STN, "readwrite"); t.objectStore(STN).put(v, KEY);
      t.oncomplete = function(){ ok(true); db.close(); }; t.onerror = t.onabort = function(){ ok(false); db.close(); }; } catch(e) { ok(false); } }); }).catch(function(){ return false; }); }
  // 예전 opLoadIdx 와 같은 다듬기 (index.html 「function opLoadIdx」 와 똑같이 맞출 것)
  function proc(r){ return {sym:r[0], name:r[1], mkt:r[2], built:r[4], etf:r[5] === "E", tier:r[6] || 0, key:norm(r[0] + " " + r[1] + " " + r[3]), n1:norm(r[1]), s1:norm(r[0]), alts:r[3].split(" ").map(norm),
    altRaw: r[3].split(" ").filter(function(w){ return /[가-힣]{2,}/.test(w); })}; }
  var SEP = "\u0001";
  function pack(L){ return JSON.stringify(L.map(function(r){ return [r.sym, r.name, r.mkt, r.built, r.etf ? 1 : 0, r.tier, r.key, r.n1, r.s1, r.alts.join(SEP), r.altRaw.join(SEP)]; })); }
  function unpack(s){ return JSON.parse(s).map(function(a){ return {sym:a[0], name:a[1], mkt:a[2], built:a[3], etf:!!a[4], tier:a[5], key:a[6], n1:a[7], s1:a[8],
    alts: a[9] ? a[9].split(SEP) : [""], altRaw: a[10] ? a[10].split(SEP) : []}; }); }
  function save(L){ var s; try { s = pack(L); } catch(e) { return; } put({f: FMT, t: Date.now(), n: L.length, s: s}); }
  function swap(L){ OPIDX = L; try { PHON = null; OP_CHO = null; } catch(z) {} window.__opidxAt = Date.now(); }
  // 멈춤 없이 조금씩 다듬기 (뒤에서 새로 받을 때만)
  function procSlow(x){ return new Promise(function(ok){ var out = new Array(x.length), i = 0;
    (function step(){ var end = Math.min(x.length, i + 1500); for (; i < end; i++) out[i] = proc(x[i]); if (i < x.length) setTimeout(step, 16); else ok(out); })(); }); }
  function refresh(){
    if (refreshing) return; refreshing = true;
    getJSON(OPD + "idx.json", {ttl: 0}).then(function(x){ if (!Array.isArray(x) || x.length < 1000) throw 0; return procSlow(x); })
      .then(function(L){ swap(L); window.__opidxSrc = "새로 받음(뒤에서)"; save(L); })
      .catch(function(){}).then(function(){ refreshing = false; });
  }
  window.opLoadIdx = function(){
    if (OPIDX) return Promise.resolve(OPIDX);
    if (P) return P;
    var t0 = performance.now();
    P = get().catch(function(){ return null; }).then(function(rec){
      if (!OPIDX && rec && rec.f === FMT && rec.s && rec.n > 1000){
        try { swap(unpack(rec.s)); window.__opidxSrc = "폰 저장본 " + new Date(rec.t).toLocaleString("ko-KR"); } catch(e) { OPIDX = null; }
        if (OPIDX){ window.__opidxMs = Math.round(performance.now() - t0);
          if (Date.now() - rec.t > TTL) setTimeout(refresh, 8000);
          return OPIDX; }
      }
      if (OPIDX) return OPIDX;
      return orig().then(function(L){ window.__opidxSrc = "새로 받음"; window.__opidxMs = Math.round(performance.now() - t0); window.__opidxAt = Date.now();
        setTimeout(function(){ save(L); }, 1500); return L; });
    });
    P.then(null, function(){ P = null; });   // 실패하면 다음에 다시
    return P;
  };
  // 첫 화면이 다 뜬 뒤 쉬는 틈에 미리 — 🔍 누르는 순간 준비돼 있게
  function warm(){
    try { var c = navigator.connection; if (c && c.saveData) return; } catch(z) {}
    var go = function(){ if (!OPIDX) window.opLoadIdx().catch(function(){}); };
    if (window.requestIdleCallback) requestIdleCallback(go, {timeout: 4000}); else go();
  }
  if (document.readyState === "complete") setTimeout(warm, 6000);
  else window.addEventListener("load", function(){ setTimeout(warm, 6000); });
})();
;
__bk(104);
/* ======== split.js ======== */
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
  try { new MutationObserver(function(){ clearTimeout(window.__hpMo); window.__hpMo = setTimeout(function(){ try { teaser(); autoOpen(); } catch(x) {} }, 200); })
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
;
__bk(105);
/* ======== mkt1224.js ======== */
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
      var h = html(E); if (h !== LAST){ box.innerHTML = h; LAST = h; }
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
  function sheetHtml(k){
    var g = G(k); if (!g) return "";
    var N = NAT[k], T = TR && TR[N], w = weekOf(k), ed = edgeOf(g);
    var h = '<div class="mk-sh-h"><div><b>' + e(g.name) + '</b><small>' + (NN[N] || "") + (g.day ? " · " + e(g.day) + " 종가" : "") + '</small></div><span class="' + cl(g.chg) + '">' + sg(g.chg) + '</span><button type="button" data-mk24x="1" aria-label="닫기">✕</button></div>';
    h += '<div class="mk-sq"><span><small>규칙상 주식 몫</small><b>' + (g.share == null ? "–" : g.share + "%") + '</b></span><span><small>바닥 점검</small><b>' + (g.lv == null ? "–" : LVI[g.lv] + " " + LVT[g.lv]) + '</b></span><span><small>6개월 이익 확률</small><b>' + (g.up6 == null ? "–" : Math.round(g.up6) + "%") + '</b></span></div>';
    h += chart(g);
    if (g.when) h += '<p class="mk-sl' + (ed ? " hot" : "") + '"><em>🔓 ' + (g.share >= 100 ? "줄이는 때" : "다시 사는 때") + '</em>' + e(g.when) + (g.far ? '<small>' + e(g.far) + (g.us ? " · S&P500·나스닥100 한 묶음 규칙(선은 S&P500 기준)" : "") + '</small>' : '') + '</p>';
    if (g.up6 != null) h += '<p class="mk-sl"><em>🎲 과거 같은 판정이던 날</em>100만원 넣고 6개월 — 10번 중 ' + Math.round(g.up6 / 10) + '번 이익' + (g.r6 != null ? ' · 평균 ' + won(g.r6) : '') + (g.m6 != null ? ' · 도중 ' + won(g.m6) + '까지 견딤' : '') + (g.broke != null ? '<small>10번 중 ' + Math.round(g.broke / 10) + '번은 저점을 한 번 더 깼어요' + (g.pool ? " · 13곳 합친 숫자" : "") + '</small>' : '') + '</p>';
    if (g.duel && g.duel.c){ var a = g.duel.c.now, b = g.duel.c.wait; h += '<p class="mk-sl"><em>🥊 지금 사기 vs 선 넘길 기다리기</em>바로 산 쪽 평균 ' + won(a.avg) + '(도중 ' + won(a.dip) + ') · 기다린 쪽 ' + won(b.avg) + '(도중 ' + won(b.dip) + ')<small>과거 이 자리에서 100만원 · 6개월</small></p>'; }
    if (w) h += '<p class="mk-sl' + (w.on ? " good" : "") + '"><em>' + e(w.t) + '</em>' + e(w.s) + '</p>';
    if (T){
      var us = N === "US", ld = (T.lead || []).slice(0, 3), sk = (T.stk || []).slice(0, 3);
      if (ld.length || sk.length){
        h += '<div class="mk-st"><div class="mk-hh"><b>' + (NN[N] || "") + ' 센 업종 · 센 종목</b><span>3개월 수익률</span></div>';
        if (ld.length) h += '<p>' + ld.map(function(s){ return '<span>' + (s.icon || "") + " " + e(s.name) + ' <b class="' + cl(s.m && s.m[1]) + '">' + sg(s.m && s.m[1], 0) + '</b></span>'; }).join("") + '</p>';
        if (sk.length) h += '<p>' + sk.map(function(s){ return '<span>' + e(s.n) + (us && s.s ? '<i>' + e(s.s) + '</i>' : '') + ' <b class="' + cl(s.r3) + '">' + sg(s.r3, 0) + '</b></span>'; }).join("") + '</p>';
        h += '<span class="mk-nt">나라 기준(지수별 아님) · 추세가 이어지는 곳 · 매수 추천 아님' + (g.share != null && g.share <= 0 ? " · 이 시장은 규칙상 쉬는 중" : "") + '</span></div>';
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

  var T = 0; function soon(){ clearTimeout(T); T = setTimeout(paint, 120); }
  try { new MutationObserver(soon).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  try { new MutationObserver(soon).observe(document.documentElement, {attributes: true, attributeFilter: ["data-hp", "data-ez"]}); } catch(x) {}
  setInterval(paint, 30000); setInterval(load, 600000);
  load(); setTimeout(paint, 400);
  window.__mk24 = {paint: paint, sheet: function(k){ var h = sheetHtml(k); if (h) openSheet(h); }, img: imgSheet};
})();
;
__bk(106);
__be(9);
