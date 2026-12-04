/* 📦 app.b09.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 9/9 (pick.js … stab.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(9,93,["pick.js", "weekdir.js", "fan.js", "dial.js", "notice.js", "split.js", "stab.js"],[4, 173, 230, 375, 488, 564, 679]);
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
        ? '<span class="wk-l up"><b>🌤 이번 주 위쪽 우세</b><small>' + on.join(" · ") + ' → 닮은 장(급등 뒤 급락)에서 5일 뒤 오른 비율 ' + (W.d2 ? "55~68%" : "54~59%") + ' · 평소 46~50%</small><em>한국에서만 검증 통과한 신호</em></span>'
        : '<span class="wk-l"><b>⛅ 이번 주 신호 없음</b><small>S&P500 5일 ' + sg(W.sp.chg5) + ' · 미 반도체 5일 ' + sg(W.sox.chg5) + ' — 반반 쪽</small></span>';
    }
    if (!mk || !RG[mk.rg]) return "";
    return '<span class="wk-l q">⛅ 이번 주 검증된 신호 없음 · 꼴 「' + RG[mk.rg] + '」 ' + sg(mk.dd) + ' · 이 꼴 평소 5일 뒤 오른 비율 ' + BASE[mk.rg] + '</span>';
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
/* ======== fan.js ======== */
/* 🪭 12/3 A12/3-1 「지나온 후보 부채꼴 — 앱이 띄운 뒤 실제로 어디로 갔나」 (사용자 12/3 「네 추천대로 해」)
   👀 오늘 눈여겨볼 종목(pick.js)을 펼치면 맨 위에 그림 한 장:
   ① 가로 = 신호 뒤 거래일 0→20 · 세로 = 신호 날 값에서 오르내린 %
   ② 고른 시장 하나(칩 · 기본 = 목록 맨 위 후보의 시장)의 지난 실제 컵 신호가 옅은 선으로 깔리고,
      날마다 가운데 값(중간값) 줄 + 4개 중 가운데 2개(25~75%) 띠가 부채꼴로 퍼짐
   ③ 오늘 목록에 있는 후보는 굵은 선(그 종목 신호 뒤 지금까지 걸어온 길) · 끝에 점 — 「이 점이 앞으로 들어갈 길」
   ④ 목록에서 −10% 밑으로 밀려 사라진 후보도 옅은 선으로 그대로 남음(숨기지 않음)
   ⑤ 선 근처를 누르면 그 종목·신호 날짜·지금 오르내림
   ⑥ 머리에 「신호 N개 · 서로 다른 날 M일」 — M 이 10일 밑이면 띠·중간값을 그리지 않고 선만(한두 번의 하락장을 찍은 사진일 수 있어서)
   자료: archive/x/perf_cup.json signals[].path(이미 날마다 갱신 · 새 자료 없음) · 새 판정 없음 · 예측 아님 · 사라는 뜻 아님 */
(function(){
  var MK = null, P = null, T0 = 0, BUSY = false, PICK = null, XMAX = 20;
  var NM = {KR: "한국", US: "미국", JP: "일본", HK: "홍콩", CN: "중국"}, ORD = ["KR", "US", "JP", "HK", "CN"];
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(1); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function nm(s){ return String(s || "").replace(/\s+-\s+.*$/, "").replace(/\s+(Common|Class [A-Z]|Ordinary|American Depositary).*$/i, "").replace(/,?\s+(Inc|Corp|Corporation|Co|Ltd|Limited|plc|N\.V|S\.A|Holdings?|Group|CORP|CO|LTD|INC)\.?$/i, "").trim(); }
  function mkt(c){ c = String(c || ""); if (/\.K[SQ]$/.test(c)) return "KR"; if (/\.T$/.test(c)) return "JP"; if (/\.HK$/.test(c)) return "HK"; if (/\.S[SZ]$/.test(c)) return "CN"; return "US"; }
  function load(){
    if (P && Date.now() - T0 < 600000) return Promise.resolve(P);
    if (BUSY || !window.getJSON) return Promise.resolve(P); BUSY = true;
    return getJSON("archive/x/perf_cup.json?" + Math.floor(Date.now() / 600000), {ttl: 600000}).then(function(j){ BUSY = false; if (j && j.signals) { P = j; T0 = Date.now(); } return P; }, function(){ BUSY = false; return P; });
  }
  /* 오늘 목록의 ☕ 컵 후보 코드(🪃 바닥 반등 줄은 뺌) — 순서 그대로 */
  function cands(){
    var b = document.querySelector("#pickbox .pk-b"); if (!b) return [];
    var out = [], cup = false;
    Array.prototype.forEach.call(b.children, function(n){
      if (n.classList.contains("pk-k")) { cup = /☕/.test(n.textContent); return; }
      if (!cup) return;
      var rows = n.matches && n.matches(".pk-r[data-op]") ? [n] : n.querySelectorAll ? n.querySelectorAll(".pk-r[data-op]") : [];
      Array.prototype.forEach.call(rows, function(r){ out.push({code: r.getAttribute("data-op"), off: r.classList.contains("off")}); });
    });
    return out;
  }
  function q(a, p){ if (!a.length) return null; var s = a.slice().sort(function(x, y){ return x - y; }), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function model(m){
    var S = P.signals.filter(function(s){ return s.mkt === m && s.path && s.path.length; });
    var days = {}; S.forEach(function(s){ days[s.d0] = 1; });
    var C = cands(), cs = {}, mine = [];
    C.forEach(function(c){ cs[c.code] = c; });
    S.forEach(function(s){ if (cs[s.code]) mine.push(s); });
    var st = [];
    for (var t = 0; t <= XMAX; t++){
      var v = S.filter(function(s){ return s.path.length > t; }).map(function(s){ return s.path[t]; });
      st.push(v.length >= 5 ? {n: v.length, md: q(v, .5), lo: q(v, .25), hi: q(v, .75)} : null);
    }
    var last = null; for (var k = XMAX; k >= 0; k--) if (st[k]) { last = k; break; }
    return {m: m, S: S, M: Object.keys(days).length, mine: mine, st: st, last: last, band: Object.keys(days).length >= 10};
  }
  function chart(D){
    var W = 340, H = 196, L = 34, R = 8, T = 10, B = 22, w = W - L - R, h = H - T - B;
    var vals = [0];
    D.st.forEach(function(x){ if (x && D.band) vals.push(x.lo, x.hi); });
    D.S.forEach(function(s){ s.path.slice(0, XMAX + 1).forEach(function(v){ vals.push(v); }); });
    var lo = Math.max(-50, Math.min.apply(null, vals)), hi = Math.min(50, Math.max.apply(null, vals));
    var sp = Math.max(10, hi - lo); lo = Math.floor((lo - sp * .06) / 5) * 5; hi = Math.ceil((hi + sp * .06) / 5) * 5;
    function X(t){ return L + w * t / XMAX; } function Y(v){ return T + h * (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo); }
    function line(a){ return a.slice(0, XMAX + 1).map(function(v, i){ return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join(""); }
    var g = "", step = (hi - lo) > 40 ? 20 : 10;
    for (var v = Math.ceil(lo / step) * step; v <= hi; v += step)
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" class="fn-g' + (v === 0 ? ' z' : '') + '"/><text x="' + (L - 4) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" class="fn-t" text-anchor="end">' + (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + '</text>';
    [0, 5, 10, 15, 20].forEach(function(t){ g += '<text x="' + (t === XMAX ? W - R : t ? X(t) : L - 2).toFixed(1) + '" y="' + (H - 6) + '" class="fn-t" text-anchor="' + (t === XMAX ? "end" : t ? "middle" : "start") + '">' + (t ? t + "일" : "신호") + '</text>'; });
    var mineSet = {}; D.mine.forEach(function(s){ mineSet[s.code] = 1; });
    var bg = D.S.filter(function(s){ return !mineSet[s.code] && s.path.length > 1; }).map(function(s){ return '<path d="' + line(s.path) + '" class="fn-l"/>'; }).join("");
    var band = "", med = "";
    if (D.band && D.last != null){
      var up = [], dn = [], mm = [];
      for (var t = 0; t <= D.last; t++){ var x = D.st[t]; if (!x) continue; up.push([X(t), Y(x.hi)]); dn.unshift([X(t), Y(x.lo)]); mm.push([X(t), Y(x.md)]); }
      band = '<path d="M' + up.concat(dn).map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + 'Z" class="fn-b"/>';
      med = '<path d="M' + mm.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + '" class="fn-m"/>';
      var e0 = D.st[D.last]; med += '<circle cx="' + X(D.last).toFixed(1) + '" cy="' + Y(e0.md).toFixed(1) + '" r="3" class="fn-md"/>';
    }
    var mine = D.mine.map(function(s){ var a = s.path.slice(0, XMAX + 1), i = a.length - 1;
      return '<path d="' + line(a) + '" class="fn-c"/><circle cx="' + X(i).toFixed(1) + '" cy="' + Y(a[i]).toFixed(1) + '" r="3.6" class="fn-cd"/>'; }).join("");
    var mouth = '<circle cx="' + X(0).toFixed(1) + '" cy="' + Y(0).toFixed(1) + '" r="4" class="fn-o"/>';
    D.geo = {X: X, Y: Y, L: L, w: w, W: W, H: H, lo: lo, hi: hi, T: T, h: h};
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="fn-svg" role="img" aria-label="' + e(NM[D.m]) + ' 돌파 신호 뒤 오르내림 부채꼴"><defs><clipPath id="fnclip"><rect x="' + L + '" y="' + T + '" width="' + w + '" height="' + h + '"/></clipPath></defs>' + g +
      '<g clip-path="url(#fnclip)">' + bg + band + med + mine + '</g>' + mouth + '<g class="fn-pin"></g></svg>';
  }
  function html(){
    var have = {}; P.signals.forEach(function(s){ have[s.mkt] = (have[s.mkt] || 0) + 1; });
    var C = cands(), first = C.filter(function(c){ return !c.off; })[0] || C[0];
    if (!MK || !have[MK]) MK = first && have[mkt(first.code)] ? mkt(first.code) : ORD.filter(function(m){ return have[m]; })[0];
    if (!MK) return "";
    var D = model(MK); PICK = D;
    var chips = ORD.filter(function(m){ return have[m]; }).map(function(m){ return '<button type="button" class="fn-ch' + (m === MK ? " on" : "") + '" data-fnm="' + m + '">' + NM[m] + '</button>'; }).join("");
    var head = "신호 " + D.S.length + "개 · 서로 다른 날 " + D.M + "일" + (P.first ? " · " + md(P.first) + "부터" : "");
    var x20 = D.st[XMAX], xl = D.last != null ? D.st[D.last] : null, sum;
    if (!D.band) sum = "신호 난 날이 " + D.M + "일뿐이라 가운데 줄·띠는 안 그려요 — 몇 번의 장을 찍은 사진일 수 있어요. 선 하나하나만 보세요";
    else if (x20) sum = "가운데 값: 신호 20거래일 뒤 " + sg(x20.md) + " · 4개 중 가운데 2개는 " + sg(x20.lo) + " ~ " + sg(x20.hi) + " (20일 채운 " + x20.n + "개)";
    else if (xl) sum = "가운데 값: 신호 " + D.last + "거래일 뒤 " + sg(xl.md) + " (" + xl.n + "개 · 20일 채운 신호는 아직 5개 밑)";
    else sum = "아직 날짜가 짧아요";
    var mineT = D.mine.length ? "굵은 선 = 오늘 목록 후보 " + D.mine.length + "개가 신호 뒤 걸어온 길(끝 점 = 지금)" : "오늘 목록 후보는 이 시장에 없어요 — 왼쪽 흰 점이 오늘 후보의 출발 자리";
    return '<div class="fn-h"><b>🪭 지나온 후보 부채꼴</b><small>앱이 띄운 돌파 신호가 실제로 간 길</small></div>' +
      '<div class="fn-cs">' + chips + '</div><p class="fn-n">' + e(head) + '</p>' + chart(D) +
      '<p class="fn-cap" aria-live="polite">선 근처를 누르면 어떤 종목인지 보여요</p>' +
      '<p class="fn-s">' + e(sum) + '</p><p class="fn-f">' + e(mineT) + ' · 옅은 선 = 지난 신호 하나하나(목록에서 사라진 것 포함) · 실제 기록 · 예측 아님 · 사라는 뜻 아님</p>';
  }
  function draw(){
    var b = document.querySelector("#pickbox .pk-b"); if (!b) return;
    var box = b.querySelector(".fn-box");
    if (!P){ load().then(function(j){ if (j) draw(); }); return; }
    var h = ""; try { h = html(); } catch(x) { h = ""; }
    if (!h){ if (box) box.remove(); return; }
    if (!box){ box = document.createElement("div"); box.className = "fn-box"; box.setAttribute("data-noemo", "1"); var nt = b.querySelector(".pk-nt"); if (nt) nt.insertAdjacentElement("afterend", box); else b.insertBefore(box, b.firstChild); box.__h = ""; }
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }
  function pin(ev, svg){
    var D = PICK, G = D && D.geo; if (!G) return;
    var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * G.W / r.width, py = (ev.clientY - r.top) * G.H / r.height;
    var t = Math.max(0, Math.min(XMAX, Math.round((px - G.L) / G.w * XMAX))), best = null, bd = 1e9;
    D.S.forEach(function(s){
      var i = Math.min(t, s.path.length - 1); if (i < 0) return;
      var dx = (G.X(i) - px), dy = (G.Y(s.path[i]) - py), d = dx * dx + dy * dy;
      if (d < bd){ bd = d; best = s; }
    });
    var cap = svg.parentNode.querySelector(".fn-cap"), pg = svg.querySelector(".fn-pin");
    if (!best || bd > 900){ if (cap) cap.textContent = "선 근처를 누르면 어떤 종목인지 보여요"; if (pg) pg.innerHTML = ""; return; }
    var a = best.path.slice(0, XMAX + 1);
    if (pg) pg.innerHTML = '<path d="' + a.map(function(v, i){ return (i ? "L" : "M") + G.X(i).toFixed(1) + " " + G.Y(v).toFixed(1); }).join("") + '" class="fn-p"/>';
    if (cap) cap.textContent = nm(best.name) + " · 신호 " + md(best.d0) + " · " + best.days + "거래일 지남 · 지금 " + sg(best.now) + (best.maxdd != null ? " · 가장 깊이 " + sg(best.maxdd) : "") + (best.maxup != null ? " · 가장 높이 " + sg(best.maxup) : "");
  }
  document.addEventListener("click", function(ev){
    var c = ev.target.closest && ev.target.closest("#pickbox [data-fnm]");
    if (c){ ev.stopPropagation(); MK = c.getAttribute("data-fnm"); draw(); return; }
    var s = ev.target.closest && ev.target.closest("#pickbox .fn-svg");
    if (s){ ev.stopPropagation(); pin(ev, s); }
  }, true);
  var MT = 0; try { new MutationObserver(function(){ clearTimeout(MT); MT = setTimeout(function(){ try { draw(); } catch(x) {} }, 120); }).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  window.__fanHtml = function(p, m){ if (p){ P = p; T0 = Date.now(); } if (m) MK = m; return P ? html() : ""; };   // 점검용
  var st = document.createElement("style");
  st.textContent = ".fn-box{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 10px 8px;margin:0 0 10px}" +
    ".fn-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.fn-h b{font-size:14px}.fn-h small{font-size:12px;color:var(--sub)}" +
    ".fn-cs{display:flex;gap:6px;margin:8px 0 4px;flex-wrap:wrap}.fn-ch{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--sub);cursor:pointer}.fn-ch.on{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700}" +
    ".fn-n{margin:2px 0 4px;font-size:12px;color:var(--sub)}.fn-svg{display:block;width:100%;height:auto;touch-action:manipulation;cursor:pointer}" +
    ".fn-g{stroke:var(--line);stroke-width:.6}.fn-g.z{stroke:var(--dim);stroke-width:.9}.fn-t{fill:var(--dim);font-size:9.5px}" +
    ".fn-l{fill:none;stroke:var(--dim);stroke-width:.8;opacity:.28}.fn-b{fill:var(--acc);opacity:.2}.fn-m{fill:none;stroke:var(--acc);stroke-width:2.2}.fn-md{fill:var(--acc)}" +
    ".fn-c{fill:none;stroke:#f5b942;stroke-width:2.2}.fn-cd{fill:#f5b942;stroke:var(--panel);stroke-width:1.2}.fn-o{fill:var(--text);stroke:var(--panel);stroke-width:1.5}.fn-p{fill:none;stroke:var(--text);stroke-width:2}" +
    ".fn-cap{margin:4px 0 2px;font-size:12.5px;color:var(--text);min-height:18px;line-height:1.45;word-break:keep-all}.fn-s{margin:2px 0;font-size:13px;font-weight:700;line-height:1.45;word-break:keep-all}.fn-f{margin:2px 0 0;font-size:11.5px;color:var(--sub);line-height:1.45;word-break:keep-all}";
  document.head.appendChild(st);
})();
;
__bk(95);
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
__bk(96);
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
__bk(97);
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
    RM + " > :not(#sayhero):not(#saylist):not(#mnbox):not(#ezmore):not(#hmbody):not(#ezhero):not(#jobmap):not(#ezrows):not(#mo19):not(#stabbar):not(.loading):not(.wow-sk):not(.hero){display:none!important}" +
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
    if (hp === "mkt") openOnce("ezg", "#sayhero .ezg-old[data-ezgopen]", function(b){ return b.classList.contains("on"); });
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
__bk(98);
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
    b.querySelector("button").onclick = function(){ b.remove(); try { if (window.getJSONdrop) getJSONdrop(); G(window.curKey ? curKey() : window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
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
      el.querySelector("button").onclick = function(){ try { if (window.getJSONdrop) getJSONdrop(); G(window.curKey ? curKey() : window.cur, (typeof curDate !== "undefined" && window.M && M.cats && M.cats[window.cur]) ? curDate : undefined); } catch(e) { location.reload(); } };
    }
  }, 3000);
})();
;
__bk(99);
__be(9);
