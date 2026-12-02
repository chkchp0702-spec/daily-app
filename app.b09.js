/* 📦 app.b09.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 9/9 (pick.js … stab.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(9,93,["pick.js", "dial.js", "notice.js", "stab.js"],[4, 164, 277, 353]);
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
      gj(RM + "lab/k1202_pickbt.json", 1800000), gj(RM + "lab/pick_today.json", 1800000), window.__sayModel ? window.__sayModel().catch(function(){ return null; }) : null])
      .then(function(r){ BUSY = false; D = {cid: cid, cards: r[0], perf: r[1], live: r[2], bt: r[3], today: r[4], M: r[5]}; T0 = Date.now(); return D; }, function(){ BUSY = false; return D; });
  }

  function shares(){
    var o = {}; try { (D.M && D.M.easy && D.M.easy.grid || []).forEach(function(g){ if (g.share != null) o[g.key] = g.share; }); } catch(x) {}
    return o;
  }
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
      out.push({code: x.code, name: x.name, key: keyOf(x.code), ath: x.tag === "사상최고가 돌파", brkday: x.brkday, dist: dist, liveAt: lv && lv.d != null ? (lv.s || "") : "", score: x.score || 0, pt: pts(x.point)});
    });
    var S = shares();
    out.forEach(function(x){ x.share = S[x.key] != null ? S[x.key] : null; x.open = x.share == null || x.share > 0; });
    out.sort(function(a, b){ return (b.open - a.open) || (b.ath - a.ath) || (b.score - a.score); });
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
    var c = ((T && T.cands) || []).filter(function(x){ return x.earn_ok && pass.indexOf(BTM[x.key] || x.mkt) >= 0 || x.earn_ok && pass.indexOf("ALL") >= 0; }).slice(0, 3);
    c.forEach(function(x){ x.share = S[x.key] != null ? S[x.key] : null; });
    return {state: "pass", t: c.length ? "" : "오늘은 조건 맞는 종목이 없어요", c: c, at: T && T.day};
  }

  function rowCup(x){
    var sub = (x.ath ? "★ 사상최고가 돌파" : "돌파") + " " + md(x.brkday) + (x.dist != null ? " · 기준가 " + sg(x.dist) + (x.liveAt ? " <small>(" + e(x.liveAt) + ")</small>" : "") : "");
    return '<button type="button" class="pk-r' + (x.open ? "" : " off") + '" data-op="' + e(x.code) + '">' +
      '<span class="pk-n"><b>' + e(nm(x.name)) + '</b><em>' + (FLAG[x.key] || "") + " " + e(MKN[x.key] || "") + '</em></span>' +
      '<span class="pk-s">' + sub + '</span>' + (x.pt ? '<span class="pk-p">' + e(x.pt) + '</span>' : '') +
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
    var C = cups(), on = C.filter(function(x){ return x.open; }), off = C.filter(function(x){ return !x.open; }), B = bottom();
    var sum = "☕ 컵 돌파 " + (C.length ? on.length + (off.length ? " · 대기 " + off.length : "") : "없음") + " · 🪃 바닥 반등 " + (B.state === "pass" ? (B.c.length + "") : "검증 중");
    var h = '<button type="button" class="say-l pk-h' + (OPEN ? " on" : "") + '" data-pkopen="1" aria-expanded="' + OPEN + '"><b>👀 오늘 눈여겨볼 종목</b><span>' + e(sum) + '</span><i>' + (OPEN ? "▴" : "▾") + '</i></button>';
    if (!OPEN) return h;
    h += '<div class="pk-b"><p class="pk-nt">후보일 뿐 · 사라는 뜻 아님 · 시장 판정(주식 몫)이 먼저예요</p>';
    h += '<div class="pk-k">☕ 컵 완성 후 돌파 <small>' + (D.cid ? md(D.cid) + " 스캔 · 눈 검사 통과" : "") + '</small></div>';
    if (!C.length) h += '<p class="pk-e">최근 10일 안에 돌파한 컵이 없어요' + (D.cards && D.cards.top ? " · 돌파 직전 그릇 " + D.cards.top.length + "개는 신호 탭에서" : "") + '</p>';
    else h += on.slice(0, 5).map(rowCup).join("") + (off.length ? '<details class="pk-d"><summary>⏸ 시장이 기다리는 곳 ' + off.length + '개</summary>' + off.slice(0, 6).map(rowCup).join("") + '</details>' : '');
    var pl = perfLine(C.map(function(x){ return x.key; })), gl = gateLine();
    if (pl) h += '<p class="pk-f">' + e(pl) + '</p>'; if (gl) h += '<p class="pk-f">' + e(gl) + '</p>';
    h += '<div class="pk-k">🪃 크게 빠졌는데 실적 버티고 바닥에서 거래량 터진 종목</div>';
    if (B.state === "pass") h += B.c.map(rowBtm).join("") + (B.t ? '<p class="pk-e">' + e(B.t) + '</p>' : '');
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
/* ======== dial.js ======== */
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
;
__bk(94);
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
__bk(95);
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
__bk(96);
__be(9);
