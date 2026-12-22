/* CH Investing — 🗣 오늘 첫 화면 「한 목소리」 (11/24 사용자 「오늘을 더 심플하고 가독성 있게 · 통일성 있게 다 같은 말을 하게」 → 냉정 분석 7차 「다 진행 · 3번 네 추천대로」)
   ① 숫자·말의 원본은 market/say.json 하나(market-strategy-report src/say.py) — 주식 몫 · 다시 늘리는 선 · 남은 거리 · 오늘 규칙 한 단어(늘리기·지키기·줄이기)
   ② 첫 화면 = 한 문장 + 지수 2칸 + 주식 몫 3줄(남은 거리 막대 — 장중엔 실시간 값으로 다시 계산) + 한 줄 + 보내기 단추
   ③ 그 아래 = 오늘 왜 움직였나 · (내 종목·대형주·이번 주·고객 질문 한 줄씩) · 근거 더 보기 — 지운 것 없음, 예전 칸은 근거 줄을 누르면 열림
   ④ 순서는 CSS order 로만 바꿈(다른 스크립트가 칸을 끼워 넣는 자리는 그대로 — 서로 자리 다툼 없음) · 새 화면 없음(12/1 동결)
   ⑤ 📨 「이 화면 그대로 고객에게」 = 같은 모델(window.__sayModel)로 한 장을 그림(onepage.js SCREENS.say)
   say.json 을 못 받으면 아무것도 안 바꿈 → 예전 첫 화면 그대로 */
(function(){
  var RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var S = null, K = null, FU = null, FL = "", T0 = 0, OPEN = {}, PT = null, BR = null, FB = null, BN = null, LX = null, LJ = null, LU = null, NW = null, BL = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u, ttl){ if (!window.getJSON) return Promise.resolve(null); return getJSON(u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000)), {ttl: ttl || 300000}).catch(function(){ return null; }); }
  function kst(){ return new Date(Date.now() + 9 * 3600e3); }
  function today(){ return kst().toISOString().slice(0, 10); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function cl(v){ return v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function n0(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function cur(){ return (typeof window.cur !== "undefined" && window.cur) || ""; }
  function EZ(){ return !window.ezMode || window.ezMode() === "easy"; }

  function load(){
    if (S && Date.now() - T0 < 120000) return Promise.resolve(S);
    var P = [gj(RM + "say.json", 120000), gj("archive/x/live_kr.json", 120000), gj("archive/x/live_us_pre.json", 120000), window.__flowLine ? window.__flowLine().catch(function(){ return ""; }) : "",
      gj(RM + "port.json", 600000), gj(RM + "bear.json", 300000), gj(RM + "floor_bt.json", 3600000), gj(RM.replace(/market\/$/, "brain/") + "state.json", 600000),
      gj("archive/x/live_ix.json", 300000), gj("archive/x/live_jp.json", 300000), gj("archive/x/live_us.json", 300000),
      gj(RM + "lab/k1130_now_vs_wait.json", 3600000).catch(function(){ return null; }), gj(RM + "bear_log.json", 1800000).catch(function(){ return null; })];
    /* ⚡ 12/7 「처음 켤 때 느림」 — 첫 화면이 자료 13개가 「다」 올 때까지 기다려서, 덜 중요한 파일 하나만 늦어도 첫 화면이 그만큼 늦었음
       → 꼭 필요한 4개(판정 say · 한국 시세 · 포트 · 계기판 bear)는 끝까지 기다리고, 나머지는 4초까지만 기다림 · 늦게 온 것은 오는 대로 다시 그림 */
    var ESS = {0: 1, 1: 1, 4: 1, 5: 1}, late = false;
    var Q = P.map(function(p, i){ p = Promise.resolve(p); if (ESS[i]) return p;
      return Promise.race([p.catch(function(){ return null; }), new Promise(function(ok){ setTimeout(function(){ late = true; ok(undefined); }, 4000); })]); });
    function put(r){ if (r[0] && r[0].markets){ var first = !S; S = r[0]; T0 = Date.now(); if (first) setTimeout(function(){ try { if (window.__h2apply) __h2apply(true); } catch(x) {} }, 60); } K = r[1] || K; FU = r[2] || FU; FL = r[3] || FL; PT = r[4] || PT; BR = r[5] || BR; FB = r[6] || FB; BN = r[7] || BN; LX = r[8] || LX; LJ = r[9] || LJ; LU = r[10] || LU; NW = (r[11] && r[11].markets) ? r[11] : NW; BL = Array.isArray(r[12]) ? r[12] : BL; }
    return Promise.all(Q).then(function(r){ put(r.map(function(x){ return x === undefined ? null : x; }));
      if (late) Promise.all(P.map(function(p){ return Promise.resolve(p).catch(function(){ return null; }); })).then(function(r2){ put(r2); try { draw(); } catch(x) {} });
      return S; });
  }
  window.__sayNow = function(){ return S; };
  window.__bearNow = function(){ return BR; };   // 🗣 11/29 사용자 「왜 또 다른 얘기하냐 · 통일성!!!!」 — 닮은 장 카드도 오늘 표와 같은 bear.json 을 읽게
  window.__sayLoad = load;
  /* 🪢 12/20 사용자 「미국 반도체가 하루 아침에 100이 되는 게 과연 맞나」→「ㅇㅇ」 — 규칙(종가 하루)은 그대로 두고, 지금 몫을 만든 선 위 1% 안에 걸친 시장엔 「선에 걸침」을 붙임
     근거: 서버 실험 칸 k1220_thincross(12/20) — 하락장에서 선을 처음 넘은 날 중 1% 안으로 넘은 291번은 56%가 5일 안에 다시 선 아래(1~3% 41% · 3%↑ 24%) · 미국 반도체만 57번 중 61%
     「살 때만 확인」은 수익이 못 이겨 규칙은 안 바꿈 · 표시만 · 자료 = bear.json(종가) */
  var EDGE_LN = {a50: [["50일선", "m50"]], a200: [["200일선", "m200"]], half5020: [["50일선", "m50"], ["200일선", "m200"]], half200: [["200일선", "m200"]]};
  function edgeOf(m){
    try {
      if (!m || !m.close || !m.analog) return null;
      var a = m.analog, st = a.stock != null ? a.stock : (m.cash != null ? 100 - m.cash : null);
      if (!(st > 0)) return null;
      var L = EDGE_LN[a.k] || [];
      for (var i = 0; i < L.length; i++){ var lv = +m[L[i][1]]; if (!(lv > 0)) continue; var d = (m.close / lv - 1) * 100;
        if (d >= 0 && d < 1) return {n: L[i][0], d: d, lv: lv, st: st, tip: L[i][0] + "보다 " + d.toFixed(1) + "% 위에 걸친 " + st + "% — 종가가 " + d.toFixed(1) + "%만 내려도 몫이 줄어요 · 과거 하락장에서 이렇게 1% 안으로 넘은 날은 10번 중 6번꼴로 5일 안에 선 아래로 돌아갔어요 · 규칙은 그대로"}; }
    } catch(x) {}
    return null;
  }
  function edgeKey(k){ if (!BR) return null; var A = (BR.markets || []).concat(BR.more || []); for (var i = 0; i < A.length; i++) if (A[i].key === k) return edgeOf(A[i]); return null; }
  window.__edge = function(m){ return typeof m === "string" ? edgeKey(m) : edgeOf(m); };

  /* ── 모델 하나 — 화면과 고객 한 장이 같이 씀 ── */
  function dtxt(d){ return d > 0.05 ? "+" + d.toFixed(1) + "% 남음" : Math.abs(d).toFixed(1) + "% 위"; }   // 말 사전: 거리는 늘 한 방향
  function model(){
    if (!S) return null;
    var td = today(), isT = !!(K && K.date === td && K.index), IX = {};
    if (K && K.index) K.index.forEach(function(x){ IX[x.name] = x; });
    var kp = IX["코스피"], kq = IX["코스닥"], hm = kst().toISOString().slice(11, 16);
    var closed = !isT || String(K.t || "") >= "15:30" || hm >= "15:40";
    var fut = FU && FU.date === td ? (FU.fut || []).filter(function(f){ return f.name === "S&P500 선물"; })[0] : null;
    var rows = S.markets.map(function(r){
      var px = isT && r.key === "kospi" && kp ? kp.last : isT && r.key === "kosdaq" && kq ? kq.last : null;
      var d = px && r.line ? (r.line / px - 1) * 100 : r.dist, live = px != null;
      var o = {key: r.key, name: r.name, share: r.share, share_txt: r.share_txt, cond: r.cond, line_txt: r.line_txt || r.cond, line: r.line, line_name: r.line_name || "", px: px || r.close, cond2: r.cond2 || "", dist: d, dist0: r.dist, live: live,
        dist_txt: d == null ? "" : dtxt(d), prev_txt: live && r.dist != null && Math.abs(r.dist - d) >= 0.3 ? "어제 " + (r.dist > 0 ? "+" : "−") + Math.abs(r.dist).toFixed(1) + "%" : "",
        fill: d == null ? 0 : Math.max(3, Math.min(100, 100 - d * 3.3)), prev_fill: r.dist == null ? null : Math.max(3, Math.min(100, 100 - r.dist * 3.3)), move: r.move};
      if (r.key === "us" && fut && fut.chg != null && r.close && r.line){ o.fut = fut.chg; o.fut_over = r.close * (1 + fut.chg / 100) > r.line; }
      o.odds = r.odds || null;
      o.steps = (r.steps && r.steps.length > 1 ? r.steps : fallbackSteps(r)).map(function(t){ var dd = t.line && px ? (t.line / px - 1) * 100 : t.dist; return {share: t.share, cond: t.cond, now: !!t.now, dir: t.dir || "", dist: dd, dprev: px && t.dist != null && Math.abs(t.dist - dd) >= 0.3 ? t.dist : null}; });
      /* 🕳 12/1 냉정 분석 8차 ⑤ — 미국 「20일선 위·200일선 아래 마감이면 나머지 절반도 현금」은 20일선이 200일선보다 위에 있으면 일어날 수 없는 조건 → 규칙은 그대로 두고 화면에서만 「지금은 해당 없음」 */
      if (r.key === "us" && usDead()){ var F = S.facts.sp500; o.cond2 = ""; o.dead = "나머지 절반을 마저 줄이는 조건(20일선 위·200일선 아래 마감)은 지금 해당 없음 — 20일선 " + n0(F.m20) + "이 200일선 " + n0(F.m200) + "보다 위라 먼저 200일선을 넘게 돼요";
        o.steps.forEach(function(t){ if (t.dir === "down" && /20일선/.test(t.cond || "")){ t.dead = true; t.dist = null; t.dprev = null; t.cond = "지금은 해당 없음"; } }); }
      return o;
    });
    // 한 문장 = 오늘 사실(코스피) + 오늘 규칙 한 단어
    var kr = rows[0] || {}, lead = "", big = isT && kp ? kp.chg : null;
    if (big != null){ var vb = big >= 3 ? (S.markets[0] && S.markets[0].below ? "반등" : "급등") : big <= -3 ? "급락" : big >= 0.5 ? "상승" : big <= -0.5 ? "하락" : "보합"; lead = "코스피 " + sg(big) + " " + vb; }
    var wk = S.word_key, tail = wk === "keep" ? (big != null && big >= 3 ? "규칙은 아직 지키기" : "오늘 규칙은 지키기") : wk === "down" ? "오늘 규칙은 줄이기" : "오늘 규칙은 늘리기";
    var num = "";
    (S.nums || []).some(function(n){
      var ok = n.when === "any" || (n.when === "kospi_up3" && big != null && big >= 3) || (n.when === "kosdaq_up3" && isT && kq && kq.chg >= 3 && !(big >= 3)) || (n.when === "kospi_live" && isT && kr.live);
      if (ok){ num = String(n.t).replace("{live}", kr.dist_txt ? kr.dist_txt.replace(" 남음", "") : ""); if (n.when === "kospi_live" && kr.prev_txt) num += " (" + kr.prev_txt + ")"; }
      return ok; });
    var tiles = [kp, kq].filter(Boolean).map(function(x){ return {n: x.name, chg: x.chg, v: x.name === "코스닥" ? (Math.round(x.last * 10) / 10).toLocaleString("en-US") : Math.round(x.last).toLocaleString("en-US")}; });
    var when = (K && K.date ? (isT ? (closed ? K.t + " 마감" : K.t + " 장중") : md(K.date) + " 마감") : "") + (S.asof ? " · 판정은 " + md(S.asof) + " 종가" : "");
    // 왜 — 업종은 큰 업종 표(live_kr sectors) 하나만 씀(업종 지도·한 장과 같은 분류)
    var secs = ((K && K.sectors) || []).filter(function(x){ return (x.n || 0) >= 30 && x.r != null; }).slice().sort(function(a, b){ return b.r - a.r; });
    var up = (K && K.up) || 0, dn = (K && K.down) || 0, tot = up + dn + ((K && K.flat) || 0), upr = tot > 100 ? Math.round(up / tot * 100) : null;
    var fm = /외국인 ([+−\-][\d,.]+(?:억|조))/.exec(FL || ""), flow = (FL || "").replace(/^코스(?:피|닥) \d+\/\d+ /, "");
    var why = [];
    if (secs.length >= 3){ why.push({k: "강한 업종", h: secs.slice(0, 2).map(function(x){ return e(x.name) + ' <b class="' + cl(x.r) + '">' + sg(x.r) + '</b>'; }).join(" · "), t: secs.slice(0, 2).map(function(x){ return x.name + " " + sg(x.r); }).join(" · ")});
      why.push({k: "약한 업종", h: secs.slice(-2).reverse().map(function(x){ return e(x.name) + ' <b class="' + cl(x.r) + '">' + sg(x.r) + '</b>'; }).join(" · "), t: secs.slice(-2).reverse().map(function(x){ return x.name + " " + sg(x.r); }).join(" · ")}); }
    var V = ((K && K.value) || []).slice(0, 2);
    if (V.length) why.push({k: "돈 몰린 종목", h: V.map(function(x){ return '<u data-op="' + e(x.s) + '">' + e(x.n) + '</u> <b class="' + cl(x.r) + '">' + sg(x.r) + '</b>'; }).join(" · "), t: V.map(function(x){ return x.n + " " + sg(x.r); }).join(" · ")});
    if (flow) why.push({k: "누가 샀나", h: e(flow).replace(/([+][\d,.]+(?:억|조))/g, '<b class="up">$1</b>').replace(/(−[\d,.]+(?:억|조))/g, '<b class="dn">$1</b>'), t: flow, go: "flow"});
    var one = [fm ? "외국인 " + fm[1] : "", secs.length ? "강한 곳 " + secs[0].name + " " + sg(secs[0].r) : "", upr != null ? "오른 종목 " + upr + "%" : ""].filter(Boolean);
    return {word: S.word, word_key: wk, why_word: S.why, lead: lead, tail: tail, num: num, tiles: tiles, rows: rows, when: when, isT: isT, big: big,
      kdate: K && K.date, numsel: (S.nums || []).filter(function(n){ return (n.when === "kospi_up3" && big != null && big >= 3) || (n.when === "kosdaq_up3" && isT && kq && kq.chg >= 3 && !(big >= 3)); })[0] || null,
      whyTitle: !K || !K.date ? "" : isT ? (big != null && big < 0 ? "오늘 왜 내렸나" : "오늘 왜 올랐나") : md(K.date) + " 장은 이랬어요", why: why, one: one, note: S.note};
  }
  /* 🩹 11/24 사용자 「장난하냐」 — 앱은 새것인데 say.json 이 계단(steps) 넣기 전 캐시 파일이면 「지금」 칸 하나만 그려졌음 → 줄 정보(선·거리·조건)로 계단을 직접 만듦 */
  function fallbackSteps(r){
    var sh = r.share, up = {cond: r.cond, line: r.line, dist: r.dist, dir: "up"};
    if (r.key === "us"){
      if (sh === 50) return [{share: 0, cond: r.cond2 || "20일선 위·200일선 아래 마감 날 나머지 절반도 현금", dir: "down"}, {share: 50, cond: "평소 몫의 절반", now: true}, Object.assign({share: 100}, up)];
      if (sh === 0) return [{share: 0, cond: "현금으로 기다림", now: true}, Object.assign({share: 100}, up)];
      return [{share: sh, now: true}];
    }
    if (sh >= 100) return [{share: 100, now: true}];
    if (r.key === "kosdaq" && sh === 50) return [{share: 50, cond: "절반은 지금부터 들고 감", now: true}, Object.assign({share: 75}, up), {share: 100, cond: "200일선 위로", dir: "up"}];
    return [{share: sh, cond: "현금으로 기다림", now: true}, Object.assign({share: 100}, up)];
  }
  function usDead(){ try { var F = S && S.facts && S.facts.sp500; return !!(F && F.m20 > 0 && F.m200 > 0 && F.m20 >= F.m200 && /20일선/.test((S.us && S.us.cond2) || "")); } catch(x) { return false; } }
  window.__usDead = usDead;
  window.__sayModel = function(){ return load().then(function(){ var M = model(); if (M) try { M.easy = easy(M); } catch(x) {} return M; }); };

  /* ── 그리기 ── */
  /* 🧒 11/24 저녁 사용자 「자세히는 놔두고 · 직관적이고 중학생도 이해하게 오늘을 쉽게 · 두뇌가 바닥·주식/현금 비중도 줄 거니 그거에 맞춰」
     ① 한 문장(쉬운 말) ② 100만원이 있다면(주식·금·현금 그림) ③ 시장마다 10칸 중 몇 칸 + 다시 사는 때 ④ 바닥인가요? 4단계 — 어려운 말(○○일선·계단·같은 꼴) 은 첫 화면에서 뺌(근거·자세히엔 그대로)
     🧠 두뇌 자리: brain/state.json 의 easy 가 있으면 그 말을 먼저 씀 — {at, say, sub, mix:{stock,gold,cash}, bottom:{kospi:{lv:"gray|orange|yellow|green", t}, kosdaq:{…}, us:{…}}, todo}. 없으면 원본(say.json)·포트(port.json)·바닥 점검표(bear.json floor)로 그림 */
  var LVN = {gray: 0, orange: 1, yellow: 2, green: 3}, LVT = ["아직 바닥 신호가 아니에요", "많이 빠져서 바닥 근처일 수 있어요", "바닥일 가능성이 높아졌어요", "바닥을 다지는 중이에요"], LVI = ["⚪", "🟠", "🟡", "🟢"];
  /* 🩹 12/4 사용자 「이게 말이 되니?」 — 두뇌가 11:35에 「코스피 7일째 올라 5,600 · 50일선까지 2.5%」를 썼는데 실제는 어제 종가 5,518(거리 4.1%) · 지금 5,411(−1.9%, 거리 6.1%)
     → 두뇌 문장도 화면에 올리기 전에 숫자를 검사: 지수 값(1,000 넘는 수)은 지금값·어제 종가·선 중 하나와 1% 안, 거리 %는 실제 거리와 0.5%p 안, 「올라」인데 오늘 −0.5% 아래면(반대도) 버리고 자동 문장 */
  function brainOk(BE, M){
    if (!BE || !(BE.say || BE.sub)) return false;
    var tx = (BE.say || "") + " " + (BE.sub || ""), R = M.rows || [], refs = [], dists = [];
    (S && S.markets || []).forEach(function(r){ if (r.close) refs.push(+r.close); if (r.line) refs.push(+r.line); (r.steps || []).forEach(function(t){ if (t.line) refs.push(+t.line); }); });
    R.forEach(function(r){ if (r.px) refs.push(+r.px); if (r.dist != null) dists.push(Math.abs(r.dist)); if (r.dist0 != null) dists.push(Math.abs(r.dist0)); });
    if (M.big != null) dists.push(Math.abs(M.big));
    (M.tiles || []).forEach(function(t){ if (t.chg != null) dists.push(Math.abs(t.chg)); });
    var big = (tx.match(/\d{1,2},\d{3}(?:\.\d+)?/g) || []).map(function(x){ return +x.replace(/,/g, ""); });
    for (var i = 0; i < big.length; i++){ if (!refs.some(function(v){ return v > 0 && Math.abs(big[i] / v - 1) <= 0.01; })) return false; }
    var pc = ((BE.sub || "").match(/(\d+(?:\.\d+)?)\s*%/g) || []).map(function(x){ return parseFloat(x); });
    for (var j = 0; j < pc.length; j++){ if (pc[j] === 0 || pc[j] === 50 || pc[j] === 100) continue; if (!dists.some(function(v){ return Math.abs(v - pc[j]) <= 0.5; })) return false; }
    if (M.big != null && M.isT){ var sy = BE.say || "";
      if (M.big <= -0.5 && /올라|올랐|오른|상승|반등|급등/.test(sy) && !/내려|내렸|하락|급락/.test(sy)) return false;
      if (M.big >= 0.5 && /내려|내렸|하락|급락/.test(sy) && !/올라|올랐|상승|반등/.test(sy)) return false;
      /* 🩹 12/22 사용자 「이게 맞는 말이야?」 — 장중 −1.8%인데 아침 07:35 두뇌 문장 「어제 +2.7%로 5,290 · 5,338까지 0.9%」가 그대로 남음(실제 거리 2.7%) — 어제 거리(dist0)·미국 거리와도 맞대서 통과했음
         → 오늘 장이 0.5% 넘게 움직였으면 어제 얘기만 하는 문장은 버리고, 코스피 선까지 거리는 「지금 거리」하고만 맞댐(0.3%p) */
      if (Math.abs(M.big) >= 0.5 && /어제|전날|지난 장/.test(sy) && !/오늘|지금|장중/.test(sy)) return false;
      var kr = R[0];
      if (kr && kr.key === "kospi" && kr.live && kr.dist != null && kr.line){
        var re = /(\d{1,2},\d{3}(?:\.\d+)?)\s*까지\s*(?:약\s*)?(\d+(?:\.\d+)?)\s*%/g, g;
        while ((g = re.exec(tx))){ if (Math.abs(+g[1].replace(/,/g, "") / kr.line - 1) <= 0.002 && Math.abs(+g[2] - kr.dist) > 0.3) return false; } } }
    return true;
  }
  /* 🩹 12/4 아래 배지 「늘리기 · 미국 주식 100%」와 💰 100만원 「주식 52만원 · 현금 43만원」이 서로 다른 말 — 미국 규칙은 100%지만 💼 포트는 흔들림 맞춤(변동성)으로 주식 칸을 줄여 둠 → 두 숫자를 한 줄에 같이 */
  function usWhy(M, mix){
    var w = M.why_word || "", us = (S && S.markets || []).filter(function(r){ return r.key === "us"; })[0];
    if (!us || us.share == null) return w;
    w = "🇺🇸 미국 규칙 " + us.share + "%";
    if (mix && mix.src && /기본 포트/.test(mix.src) && us.share > 0 && mix.stock < us.share - 3) w += " → 💼 기본 포트에선 " + mix.stock + "%";
    return w;
  }
  window.__brainOk = function(){ try { var M = model(); return M && BN && BN.easy ? brainOk(BN.easy, M) : null; } catch(x) { return null; } };
  /* 🧊 12/16 11차 ⑨ 두뇌 문장의 뜻 모를 「0% 그대로예요」「남아 0%예요」 → 무엇이 0%인지 말함(숫자는 그대로) */
  function zero0(s){ if (!s) return s; return String(s).replace(/([가-힣A-Za-z&0-9]+)[은는]\s*0%\s*그대로예요/g, "$1 주식은 계속 쉬어요(0%)").replace(/남아\s*0%예요/g, "남아 아직 현금이에요").replace(/([가-힣A-Za-z&0-9]+)[은는]\s*0%예요/g, "$1 주식은 0%(현금)예요"); }
  function easy(M){
    var BE = (BN && BN.easy && String(BN.easy.at || "").slice(0, 10) === today()) ? BN.easy : {}, big = M.big, wk = M.word_key, day = M.isT ? "오늘" : (md(M.kdate) || "지난 장");
    if ((BE.say || BE.sub) && !brainOk(BE, M)) BE = {};
    var mv = big == null ? "" : big >= 3 ? "크게 올랐어요" : big >= 0.5 ? "올랐어요" : big > -0.5 ? "거의 그대로예요" : big > -3 ? "내렸어요" : "크게 내렸어요";
    var t0 = M.tiles[0], h1 = mv ? day + " 코스피가 " + mv : (t0 ? day + " 코스피 " + sg(t0.chg) : "오늘의 시장");
    var but = (big != null && ((big >= 3 && wk !== "up") || (big <= -3 && wk === "up"))) ? "하지만 " : "";
    var h2 = wk === "up" ? "주식을 늘려도 되는 때예요" : wk === "down" ? "오늘은 주식을 줄이는 날이에요" : "아직은 현금을 들고 기다릴 때예요";
    /* 🩹 12/4 맨 위는 코스피 얘기인데 둘째 줄은 미국 규칙(늘리기)을 말해 「코스피 0%인데 늘려도 되는 때?」가 됐음 → 둘째 줄도 코스피 규칙으로 */
    var k0 = (M.rows || [])[0];
    if (k0 && k0.key === "kospi" && k0.share != null && k0.line){
      if (k0.share <= 0) h2 = k0.dist != null && k0.dist > 0.05 ? "코스피는 " + n0(k0.line) + "까지 " + k0.dist.toFixed(1) + "% 남아 아직 현금이에요" : "코스피가 선(" + n0(k0.line) + ")을 넘었어요 · 종가로 확인되면 다시 사요";
      else if (k0.share >= 100) h2 = "코스피는 주식 그대로 · " + n0(k0.line) + " 아래로 가면 줄여요";
      else h2 = "코스피는 주식 " + k0.share + "% · " + n0(k0.line) + " 위로 오면 더 사요"; }
    var ns = M.numsel, num = ns && ns.n ? "이번 하락장에서 이렇게 크게 오른 날이 " + ns.n + "번 있었는데, 그중 " + ns.broke + "번은 그 뒤에 더 내려갔어요." : "";
    // ② 100만원이 있다면 — 두뇌가 주면 그 값, 아니면 💼 기본 포트의 오늘 실제 비중
    var mix = null, src = "";
    if (BE.mix && BE.mix.stock != null){ mix = {stock: +BE.mix.stock, gold: +(BE.mix.gold || 0), cash: BE.mix.cash != null ? +BE.mix.cash : Math.max(0, 100 - BE.mix.stock - (BE.mix.gold || 0))}; src = "🧠 두뇌 판단"; }
    else if (PT && PT.rule && PT.rule.now){ var N = PT.rule.now, g = 0, c = 0, st = 0; Object.keys(N).forEach(function(k){ var v = +N[k] || 0; if (/^금/.test(k)) g += v; else if (/현금|단기채|채권/.test(k)) c += v; else st += v; }); mix = {stock: st, gold: g, cash: c}; src = "💼 기본 포트 기준"; }
    if (mix){ var tt = mix.stock + mix.gold + mix.cash || 100; mix.stock = Math.round(mix.stock / tt * 100); mix.gold = Math.round(mix.gold / tt * 100); mix.cash = 100 - mix.stock - mix.gold; mix.src = src;
      if (/기본 포트/.test(src) && mix.cash >= 20) mix.src = "💼 미국 기본 포트 기준"; }
    // ③ 시장마다 10칸
    var NM = {kospi: ["코스피", "한국 큰 회사들"], kosdaq: ["코스닥", "한국 작은·기술 회사들"], us: ["미국", "S&P500 · 나스닥100"]}, AVG = {"50일선": "최근 50일 평균값", "200일선": "최근 열 달 평균값", "20일선": "최근 한 달 평균값"};
    var rows = M.rows.map(function(r){
      var sh = r.share == null ? null : r.share, full = sh != null && sh >= 100, nx = (r.steps || []).filter(function(t){ return !t.now && t.dir === "up" && t.dist != null; })[0];
      var lab = sh == null ? r.share_txt : sh <= 0 ? "주식 없음 · 전부 현금" : sh >= 100 ? "전부 주식" : sh === 50 ? "절반만 주식" : "주식 " + sh + "%";
      var when = "", far = "";
      if (!full && r.line){ when = n0(r.line) + " 위로 올라오면" + (r.key === "us" ? " (3일 버티면)" : "") + " " + (nx && nx.share < 100 ? "더 사요" : "다시 다 사요");
        if (r.dist != null) far = r.dist > 0.05 ? "지금 " + n0(r.px) + " · " + r.dist.toFixed(1) + "% 더 올라야 해요" : "지금 " + n0(r.px) + " · 선을 넘었어요";
        if (r.prev_txt && r.dist > 0.05) far += " (" + r.prev_txt.replace("어제 +", "어제는 ") + ")"; }
      else if (full && r.line) when = n0(r.line) + " 아래로 내려가면 줄여요";
      return {key: r.key, name: (NM[r.key] || [r.name])[0], gloss: (NM[r.key] || ["", ""])[1], share: sh, lab: lab, when: when, far: far, avg: AVG[r.line_name] || "", fut: r.fut,
        dist: full ? null : r.dist, d0: full ? null : (r.live ? r.dist0 : null), line: r.line, nxt: full ? null : (nx && nx.share != null ? nx.share : 100),
        ddn: full && r.line && r.px ? (1 - r.line / r.px) * 100 : null, dnto: null, hold: r.key === "us" ? "3일 버티면" : ""};
    });
    // ④ 바닥인가요?
    var bm = {}; ((BR && BR.markets) || []).forEach(function(m){ bm[m.key] = m; });
    var bot = [["kospi", "코스피"], ["kosdaq", "코스닥"], ["sp500", "미국"]].map(function(x){
      var f = bm[x[0]] && bm[x[0]].floor, be = BE.bottom && (BE.bottom[x[0]] || (x[0] === "sp500" && BE.bottom.us));
      if (be && be.lv){ return {name: x[1], lv: LVN[be.lv] || 0, t: be.t || "", brain: true}; }
      if (!f || !f.cells) return null;
      var S_ = f.cells.filter(function(c){ return c.g === "sell" && c.st !== "na"; }).length, C_ = f.cells.filter(function(c){ return c.g === "conf" && c.st !== "na"; }).length;
      var a = S_ ? f.sell_on / S_ : 0, b = C_ ? f.conf_on / C_ : 0;
      return {name: x[1], lv: LVN[f.lv] || 0, t: (a >= 0.75 ? "팔 사람은 거의 다 팔았어요" : a >= 0.5 ? "팔 사람이 꽤 팔았어요" : "아직 덜 팔았어요") + " · " + (b >= 0.6 ? "사는 사람이 돌아왔어요" : b >= 0.3 ? "사는 사람이 조금 보여요" : "사는 사람은 아직이에요")};
    }).filter(Boolean);
    /* 🌏 11/30 사용자 「오늘에서 각 파트마다 우리가 관찰하는 모든 시장을 다 넣어 · 통일성 있게 · 확률도 모든 시장」
       지수 등락 · 주식 몫 · 바닥(+이익 확률) 세 칸 모두 같은 13곳 · 같은 순서(하락장 계기판 bear.json 순서). 판정·주식 몫·확률은 서버 값 그대로(여기서 새로 판정하지 않음).
       주식 몫: 코스피·코스닥·미국(S&P500·나스닥100 한 묶음 = 💼 포트 규칙)은 위 3줄 그대로, 나머지 9곳은 계기판의 장 꼴 규칙 몫. 선까지 거리는 바닥 점검표와 같은 값(__floorKit). */
    var KIT = window.__floorKit || null, ALL = ((BR && BR.markets) || []).concat((BR && BR.more) || []), FLG = {kr: "🇰🇷", us: "🇺🇸", jp: "🇯🇵", cn: "🇨🇳", hk: "🇭🇰"}, SHT = ["아직 아님", "바닥 근처일 수 있음", "바닥 가능성 높아짐", "바닥 다지는 중"];
    function lvKey(i){ return ["gray", "orange", "yellow", "green"][i] || "gray"; }
    function chip(key, lv){ try { return KIT ? KIT.chip(key, lv) : ""; } catch(x) { return ""; } }
    function ixOf(m){   // 최근 등락 — 실시간 자료가 계기판 종가보다 옛것이면 안 씀
      var by = function(L, re){ var a = (L && L.index) || []; for (var i = 0; i < a.length; i++) if (re.test(a[i].name)) return {chg: a[i].chg, d: a[i].date || L.date, v: a[i].last}; return null; }, r = null;
      if (LX && LX.ix && LX.ix[m.key] && m._real){ var x0 = LX.ix[m.key]; r = {chg: x0.chg, d: x0.asof, v: x0.close}; }   // 📏 11/30 계기판이 실제 지수로 바뀐 시장(과창판·나스닥100 등)은 같은 값으로
      else if (m.key === "kospi" || m.key === "kosdaq"){ r = by(K, m.key === "kospi" ? /^코스피$/ : /^코스닥$/); if (r) r.d = K.date; }
      else if (m.key === "nikkei") r = by(LJ, /닛케이/);
      else if (m.key === "sp500") r = by(LU, /S&P/);
      else if (m.key === "nasdaq") r = by(LU, /나스닥/);
      else if (LX && LX.ix && LX.ix[m.key]){ var x = LX.ix[m.key]; r = {chg: x.chg, d: x.asof, v: x.close}; }
      if (r && r.chg != null && r.d && (!m.asof || String(r.d) >= String(m.asof))) return r;
      try { var h = m.meet.lines[0].hist, n = h.length; if (n > 1 && h[n - 2][0] > 0) return {chg: (h[n - 1][0] / h[n - 2][0] - 1) * 100, d: m.meet.asof || m.asof, v: h[n - 1][0]}; } catch(x) {}
      return {chg: null, d: m.asof, v: m.close};
    }
    var td = today(), ix = ALL.map(function(m){ var r = ixOf(m); return {key: m.key, name: m.name, flag: FLG[m.nat] || "", chg: r.chg, v: r.v, day: r.d === td ? "" : md(r.d)}; });
    var rows2 = ALL.filter(function(m){ return !/^(kospi|kosdaq|sp500|nasdaq)$/.test(m.key) && m.cash != null; }).map(function(m0){
      var m = m0; try { if (KIT) m = KIT.real(m0); } catch(x) {}
      var sh = Math.max(0, Math.min(100, 100 - (+m0.cash || 0))), k = (m0.analog && m0.analog.k) || "a50", c = m.close, L = null;
      if (sh >= 100) L = /200/.test(k) && k !== "half5020" ? m.m200 : m.m50;
      else L = k === "a200" || k === "half200" ? m.m200 : k === "half5020" ? (c < m.m50 ? m.m50 : m.m200) : m.m50;
      var d = L > 0 && c > 0 ? (L / c - 1) * 100 : null, when = "", far = "";
      if (d != null){
        if (sh >= 100){ when = n0(L) + " 아래로 내려가면 줄여요"; far = d < 0 ? "지금 " + Math.abs(d).toFixed(1) + "% 위" : "지금 선보다 " + d.toFixed(1) + "% 아래 · 종가로 확인되면 줄여요"; }
        else { when = n0(L) + " 위로 올라오면 " + (k === "half5020" && L === m.m50 ? "더 사요" : "다시 다 사요"); far = d > 0.05 ? d.toFixed(1) + "% 더 올라야 해요" : "선을 넘었어요 · 종가로 확인되면 늘려요"; }
      }
      var EZ = m0._ease && L > 0 && c > 0 ? {L: L, up: L * 1.01, dn: (1 - L / c) * 100} : null;   // 🪜 12/22 선을 막 넘어 절반만 담은 시장(early.js __ease) — 다음 = 선보다 1% 위 또는 3일 연속 선 위
      if (EZ){ L = EZ.up; d = (L / c - 1) * 100; when = n0(EZ.up) + "(선보다 1% 위)이나 3일 연속 선 위 마감이면 나머지 절반"; far = "선 위 " + m0._ease.run + "일째 · 나머지 절반까지 " + Math.max(0, d).toFixed(1) + "% 더"; }
      var xi = ix[ALL.indexOf(m0)] || {}, d0 = null;
      if (sh < 100 && d != null && xi.chg != null && !xi.day) d0 = (L / (c / (1 + xi.chg / 100)) - 1) * 100;   // 오늘 움직이기 전 거리(선은 하루에 거의 안 움직여 그대로 둠)
      if (EZ) return {key: m0.key, name: m0.name, flag: FLG[m0.nat] || "", share: sh, lab: "절반만 주식", when: when, far: far,
        dist: d, d0: d0, line: L, nxt: 100, ddn: EZ.dn, dnto: 0, hold: "선 위 3일이면"};
      return {key: m0.key, name: m0.name, flag: FLG[m0.nat] || "", share: sh, lab: sh <= 0 ? "전부 현금" : sh >= 100 ? "전부 주식" : sh === 50 ? "절반만 주식" : "주식 " + sh + "%", when: when, far: far,
        dist: sh >= 100 ? null : d, d0: d0, line: L, nxt: sh >= 100 ? null : (k === "half5020" && L === m.m50 ? Math.min(100, sh + 50) : 100),
        ddn: sh >= 100 && d != null ? -d : null, dnto: sh >= 100 && (k === "a50" || k === "a200") ? 0 : null, hold: ""};
    });
    bot.forEach(function(b, i){ b.key = ["kospi", "kosdaq", "sp500"][["코스피", "코스닥", "미국"].indexOf(b.name)]; b.prob = chip(b.key, lvKey(b.lv)); });
    var bot2 = ALL.filter(function(m){ return !/^(kospi|kosdaq|sp500)$/.test(m.key) && m.floor && m.floor.cells && m.floor.cells.length; }).map(function(m){
      var lv = LVN[m.floor.lv] || 0; return {key: m.key, name: m.floor.name || m.name, flag: FLG[m.nat] || "", lv: lv, t: SHT[lv], prob: chip(m.key, m.floor.lv)}; });
    var pf = FB && FB.pooled && FB.pooled.first, cav = "";
    if (pf && pf.orange && pf.yellow && bot.some(function(x){ return x.lv === 1; })) cav = "과거에 🟠 신호 뒤에는 10번 중 " + Math.round(pf.orange.broke / 10) + "번 한 번 더 내려갔어요. 🟡·🟢이 되면 그 위험이 절반쯤으로 줄었어요.";
    if (bot.concat(bot2).some(function(b){ return b.prob; })) cav = "🎲 과거에 같은 판정이던 날 사서 6개월 들고 갔을 때 이익 본 비율 · 「저점 또 깸」은 그 사이 한 번 더 내려간 비율이에요 (눌러서 자세히)";
    /* 🧮 11/30 A11/30-1 사용자 「1번 진행」 — 13곳 한 판: 같은 13곳을 한 줄에(오늘 등락 · 주식 몫 · 바닥 단계 · 🎲 6개월 이익%) · 새 계산 없음(위 ix·rows·rows2·bot·bot2·__floorKit.pick 그대로) */
    var gb = {}, gs = {};
    bot.concat(bot2).forEach(function(b){ if (b.key) gb[b.key] = b; });
    rows.forEach(function(r){ if (r.key === "us"){ gs.sp500 = r; gs.nasdaq = r; } else gs[r.key] = r; });
    rows2.forEach(function(r){ gs[r.key] = r; });
    /* 🥊💰 11/30 사용자 「주식 비중은 다른데 이 확률이 맞다고 보니???」→「1,2번 진행」
       🥊 지금 사기 vs 규칙대로 기다리기: 실험 칸 k1130_now_vs_wait.json(시장마다 · 지금처럼 1년 고점보다 크게 빠져 있고 선 아래였던 날 · 같은 6개월 창) 그대로 — 여기서 새로 계산하지 않음.
          지금 낙폭(bear.json dd)에 맞는 칸(−30%↓ · −20%↓ · −10%↓)을 고르고, 사례가 8번 아래면 한 단계 얕은 칸. 주식 몫이 이미 100%인 시장은 안 보임(기다릴 게 없음).
       💰 % 대신 「100만원 넣었다면」: 1% = 1만원 (floor_bt r6·m6 · 실험 칸 avg·dip 그대로) */
    function duelOf(m, share){
      var M = NW && NW.markets && NW.markets[m.key]; if (!M || !M.c || (share != null && share >= 100) || m.dd == null) return null;
      var ks = m.dd <= -30 ? ["d30", "d20", "d10"] : m.dd <= -20 ? ["d20", "d10"] : m.dd <= -10 ? ["d10"] : [];
      for (var i = 0; i < ks.length; i++){ var c = M.c[ks[i]]; if (c && c.n >= 8 && c.now && c.wait) return {c: c, th: {d10: 10, d20: 20, d30: 30}[ks[i]], line: M.line}; }
      return null;
    }
    function meetDays(m){ try { var L = (m.meet.lines || []).filter(function(x){ return x.above === false && x.days != null; })[0]; return L ? {n: L.days, d: L.date || ""} : null; } catch(x) { return null; } }
    var grid = ALL.map(function(m, i){
      var x = ix[i] || {}, b = gb[m.key], s = gs[m.key], p = null;
      try { if (KIT && KIT.pick && b) p = KIT.pick(m.key, lvKey(b.lv)); } catch(_) {}
      return {key: m.key, i: i, name: m.key === "sp500" ? "S&P500" : m.key === "nasdaq" ? "나스닥100" : (b && b.name) || x.name || m.name, chg: x.chg, day: x.day,
        share: s ? s.share : null, lab: s ? s.lab : "", when: s ? s.when : "", far: s ? s.far : "", avg: s && s.avg || "", us: m.key === "sp500" || m.key === "nasdaq",
        lv: b ? b.lv : null, up6: p && p.s ? p.s.up6 : null, broke: p && p.s ? p.s.broke : null, pool: p ? p.pool : 0,
        dist: s ? s.dist : null, d0: s ? s.d0 : null, nxt: s ? s.nxt : null, line: s ? s.line : null, ddn: s ? s.ddn : null, dnto: s ? s.dnto : null, hold: s ? s.hold : "", mdays: meetDays(m),
        r6: p && p.s ? p.s.r6 : null, m6: p && p.s ? p.s.m6 : null, n6: p && p.s ? p.s.n6 : null, yrs: p && p.s && p.s.years ? p.s.years.length : null, duel: duelOf(m, s ? s.share : null), big: /^(kospi|kosdaq|sp500)$/.test(m.key)};
    });
    /* 🎯🏁 11/30 사용자 「다 비슷해 보이고 결정을 내리기가 쉽지가 않아」→「1,2번 ㄱㄱ」
       🏁 선까지 경주: 시장마다 「다시 사는 선」까지 남은 거리(위 rows·rows2 의 같은 숫자)로 줄 세움 · 꼬리 = 오늘 움직이기 전 자리
       🎯 오늘의 한 수: 그 줄의 1등 하나만 말함 — 새 예측·새 판정 아님(규칙의 선까지 거리 순서일 뿐) · 「사세요」가 아니라 「규칙상 가장 가까운 곳」 */
    var race = grid.filter(function(g){ return g.key !== "nasdaq"; }).map(function(g){
      var x = {key: g.key, name: g.key === "sp500" ? "미국" : g.name, sub: g.key === "sp500" ? "S&P500·나스닥100" : "", share: g.share, nxt: g.nxt, line: g.line, dist: g.dist, d0: g.d0, lv: g.lv, duel: g.duel};
      x.full = g.share != null && g.share >= 100; x.over = !x.full && x.dist != null && x.dist <= 0.05;
      x.step = x.dist != null && x.d0 != null ? x.d0 - x.dist : null;   // + 면 오늘 다가옴
      x.days = !x.over && g.mdays ? g.mdays.n : null;   // 🕳 12/1 ⑤ 「~n일」은 계기판(📏 언제 다시 사나)이 계산한 값 하나로 — 오늘 하루 움직임을 그대로 늘린 값(코스피 ~3일)은 계기판 27일과 달라 뺌
      x.ddn = g.ddn; x.dnto = g.dnto; x.hold = g.hold;
      return x;
    }).filter(function(x){ return x.full || x.dist != null; });
    race.sort(function(a, b){ if (a.full !== b.full) return a.full ? -1 : 1; if (a.over !== b.over) return a.over ? -1 : 1; return (a.dist - b.dist) || ((b.lv || 0) - (a.lv || 0)); });
    var act = race.filter(function(x){ return !x.full; }), top = act[0] || null, nxt2 = act[1] || null, pick = null;
    if (top){
      var nm = top.name + (top.sub ? "(" + top.sub + ")" : ""), to = top.nxt != null ? top.nxt : 100, fr = top.share == null ? 0 : top.share;
      pick = top.over ? {h: nm + " — 다시 사는 선을 넘었어요", s: "오늘 종가가 " + n0(top.line) + " 위로 확인되면 주식 몫을 " + fr + "% → " + to + "%로 늘리는 날이에요", go: top.key}
        : {h: "오늘 새로 살 곳은 없어요 · 가장 가까운 곳은 " + nm, s: n0(top.line) + "까지 " + top.dist.toFixed(1) + "% 남음 · 넘으면 주식 몫 " + fr + "% → " + to + "%", go: top.key};
      pick.pace = top.over ? "" : top.days != null ? "계기판 계산으로 약 " + top.days + "거래일" : top.step != null && top.step < -0.05 ? "오늘은 선에서 " + Math.abs(top.step).toFixed(1) + "%p 멀어졌어요" : "";
      pick.flip = nxt2 ? (top.over ? "다음으로 가까운 곳: " : "순서가 바뀌는 때: ") + nxt2.name + "(" + nxt2.dist.toFixed(1) + "% 남음)" + (top.over ? "" : "이 먼저 넘으면 그쪽이 첫 자리") : "";
      if (top.duel && top.duel.c){ var dn = top.duel.c.now, dw = top.duel.c.wait; pick.duel = "과거 이 자리 100만원 · 바로 산 쪽 평균 " + won(dn.avg) + "(도중 " + won(dn.dip) + ") · 선 넘길 기다린 쪽 " + won(dw.avg) + "(도중 " + won(dw.dip) + ")"; }
      pick.wait = act.filter(function(x){ return !x.over; }).length; pick.n = race.length; pick.full = race.filter(function(x){ return x.full; }).length;
    }
    /* 🚧📒💰 12/1 냉정 분석 8차 「다 진행해 네 추천대로」 — 새 판정·새 예측 없음(위 race·rows·port.json·bear_log.json 숫자 그대로)
       🚧 양쪽 경계: 사는 선뿐 아니라 「다 담은 시장이 줄이는 선」까지 같이 — 선까지 1.5% 안 = 오늘 바뀔 수 있음 · 5% 안 = 다가옴 · 그 밖 = 멀다
       📒 규칙 통장: 💼 포트의 실제 성적(port.json stat) + 코스피·코스닥을 현금으로 바꾼 날 종가(bear_log.json)부터 지금까지 「규칙 vs 그냥 보유」 — 뒤진 것도 그대로
       💰 다음 장면: 미국 「절반」(평소 몫의 절반 × 흔들림 조절)이 어떻게 17만원이 되는지와, 미국이 선을 넘으면 얼마가 되는지 */
    var edge = race.map(function(x){
      if (x.full) return x.ddn == null ? null : {key: x.key, name: x.name, dir: "dn", d: x.ddn, fr: x.share, to: x.dnto, line: x.line, hold: ""};
      return {key: x.key, name: x.name, dir: "up", d: Math.max(0, x.dist), over: x.over, fr: x.share == null ? 0 : x.share, to: x.nxt != null ? x.nxt : 100, line: x.line, hold: x.hold || ""};
    }).filter(Boolean).sort(function(a, b){ return a.d - b.d; });
    var edges = {hot: edge.filter(function(x){ return x.d <= 1.5; }), warm: edge.filter(function(x){ return x.d > 1.5 && x.d <= 5; }), far: edge.filter(function(x){ return x.d > 5; })};
    var book = null;
    try {
      var bk = [];
      [["kospi", "코스피"], ["kosdaq", "코스닥"]].forEach(function(k){
        var m = bm[k[0]], r = M.rows.filter(function(x){ return x.key === k[0]; })[0]; if (!m || !r || !BL || !m.since) return;
        var lg = BL.filter(function(x){ return x.key === k[0] && x.date === m.since; }).pop(), sh = r.share;
        if (!lg || !(lg.close > 0) || !(r.px > 0) || sh == null || sh >= 100 || Math.round(100 - (+m.cash || 0)) !== sh) return;
        var hold = (r.px / lg.close - 1) * 100, rule = hold * sh / 100;
        bk.push({name: k[1], since: m.since, c0: lg.close, px: r.px, share: sh, hold: hold, rule: rule, big: r.odds && r.odds.hold_big != null ? {h: r.odds.hold_big, r: r.odds.rule_big} : null});
      });
      var st = PT && PT.stat;
      if (bk.length || (st && st.ret != null)) book = {rows: bk, port: st && st.ret != null ? {ret: st.ret, spy: st.spy, kospi: st.kospi, from: PT.start, to: PT.asof} : null};
    } catch(x) {}
    var nextS = null;
    try {
      var us_ = S.markets.filter(function(x){ return x.key === "us"; })[0], vr = PT && PT.rule && PT.rule.vol_rule;
      if (mix && /포트/.test(mix.src) && us_ && us_.stage === "down_half" && us_.alloc && vr && vr.eq_scale){
        var raw = 0; Object.keys(us_.alloc).forEach(function(k){ if (!/^금|현금|단기채|채권/.test(k)) raw += +us_.alloc[k] || 0; });
        var sc = vr.active === false ? 1 : vr.eq_scale / 100;
        if (raw > 0 && Math.abs(Math.round(raw * sc) - mix.stock) <= 2){
          nextS = {raw: raw, sc: sc, steps: [{t: "지금", v: mix.stock, now: true}, {t: "미국이 선(" + n0(us_.line) + ") 넘고 3일", v: Math.round(raw * 2 * sc)}]};
          if (sc < 0.97) nextS.steps.push({t: "흔들림도 잦아들면", v: Math.round(raw * 2)});
        }
      }
    } catch(x) {}
    return {edges: edges, book: book, next: nextS, bwhy: BE.why || "", icon: big != null ? (big >= 0.5 ? "☀️" : big <= -0.5 ? "🌧" : "⛅") : wk === "up" ? "☀️" : wk === "down" ? "🌧" : "⛅", h1: zero0(BE.say) || h1 + (mv && t0 ? " (" + sg(t0.chg) + ")" : ""), h2: zero0(BE.sub) || h2, why: usWhy(M, mix), num: num, todo: BE.todo || "", mix: mix, rows: rows, bot: bot, cav: cav, ix: ix, rows2: rows2, bot2: bot2, grid: grid, race: race, pick: pick, brain: !!(BE.say || BE.sub)};
  }
  /* 🧮 13곳 한 판 — 정렬은 이 휴대폰에만 기억 · 줄 펼침·예전 두 카드는 화면 상태로만 */
  var GS = 0, GX = {}, GOLD = false, GSN = ["기본순", "등락", "주식 몫", "바닥", "🎲 이익%"];
  try { GS = +(localStorage.getItem("ez_gsort") || 0) || 0; if (!(GS >= 0 && GS < 5)) GS = 0; } catch(_) {}
  function gridSorted(G){
    var A = (G || []).slice(), k = [null, "chg", "share", "lv", "up6"][GS];
    if (!k) return A;
    return A.sort(function(a, b){
      var x = a[k], y = b[k];
      if (x == null && y == null) return a.i - b.i; if (x == null) return 1; if (y == null) return -1;
      if (y !== x) return y - x;
      if (k === "lv" && (a.up6 != null || b.up6 != null)) return (b.up6 == null ? -1 : b.up6) - (a.up6 == null ? -1 : a.up6);
      return a.i - b.i;
    });
  }
  window.__sayGrid = function(G){ return {rows: gridSorted(G), sort: GSN[GS]}; };   // 📨 고객 한 장도 같은 순서
  function won(v){ if (v == null || isNaN(v)) return "–"; var a = Math.round(Math.abs(v)); return (v > 0.5 ? "+" : v < -0.5 ? "−" : "") + a + "만원"; }
  function duelOne(r){   // 큰 3줄에 늘 보이는 한 줄
    var d = r.duel; if (!d) return "";
    return '<span class="ezg-d1">🥊 과거 이 자리에서 100만원 — 바로 산 쪽 평균 <b>' + won(d.c.now.avg) + '</b>(도중 ' + won(d.c.now.dip) + ') · 선 넘길 기다린 쪽 <b>' + won(d.c.wait.avg) + '</b>(도중 ' + won(d.c.wait.dip) + ') <small>눌러서 맞대결 ›</small></span>';
  }
  function duelHtml(r){
    var d = r.duel; if (!d) return ""; var a = d.c.now, b = d.c.wait, ww = d.c.wait_wins;
    var df = b.avg - a.avg, dd_ = b.dip - a.dip;
    var say = (Math.abs(df) < 2 ? "6개월 뒤 평균은 비슷했고" : df > 0 ? "6개월 뒤 평균도 기다린 쪽이 높았고" : "6개월 뒤 평균은 바로 산 쪽이 높았지만") + ", " +
      (dd_ > 2 ? "도중에 견딘 손실은 기다린 쪽이 " + Math.round(dd_) + "만원 작았어요" : dd_ < -2 ? "도중 손실은 기다린 쪽이 더 컸어요" : "도중 손실은 비슷했어요");
    var row = function(l, x, y, bad){ return '<span class="ezd-r"><em>' + l + '</em><b' + (bad ? ' class="dn"' : '') + '>' + x + '</b><b' + (bad ? ' class="dn"' : '') + '>' + y + '</b></span>'; };
    return '<div class="ezd"><div class="ezd-h">🥊 100만원을 넣었다면 · 6개월 뒤 <small>지금처럼 1년 고점보다 ' + d.th + '% 넘게 빠지고 ' + d.line + '일선 아래였던 ' + d.c.n + '번(서로 다른 해 ' + d.c.years + '번)</small></div>' +
      '<span class="ezd-r ezd-t"><em></em><b>바로 사기</b><b>선 넘으면 사기</b></span>' +
      row("평균", won(a.avg), won(b.avg)) + row("이익 본 비율", a.up + "%", b.up + "%") +
      row("도중에 견딘 손실", won(a.dip), won(b.dip), 1) + row("나쁜 경우(10번 중 1번)", won(a.p10), won(b.p10), 1) +
      '<span class="ezd-r"><em>끝이 더 좋았던 쪽</em><b>' + (100 - ww) + '%</b><b>' + ww + '%</b></span>' +
      '<span class="ezd-s">→ ' + say + '</span>' +
      '<span class="ez-nt">기다린 쪽 = 현금으로 있다가 ' + d.line + '일선 위로 올라온 다음 날 사고, 다시 내려가면 파는 규칙 그대로' + (d.c.wait_days ? ' · 보통 ' + d.c.wait_days + '거래일 기다림' : '') + (d.c.never ? ' · ' + d.c.never + '%는 6개월 안에 살 기회가 없었음' : '') + ' · 같은 하락장의 여러 주가 따로 세어진 숫자 · 과거 결과이며 앞날 보장 아님</span></div>';
  }
  /* 🧹 12/16 ⑤ 연 칸 기억은 그날만 — 다음 날 열면 다시 접힌 오늘 */
  function TD(){ return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  var GOPEN = false, MIXOPEN = false; try { GOPEN = localStorage.getItem("ez_gopen") === TD(); MIXOPEN = localStorage.getItem("ez_mix") === TD(); } catch(_) {}
  function pickHtml(E){
    var P = E.pick; if (!P) return "";
    return '<div class="say-sh ezp no-clp" role="button" data-ezrace="' + e(P.go) + '"><div class="ezp-k">🎯 오늘의 한 수 <small>규칙상 · 사라는 뜻 아님</small></div>' +
      '<p class="ezp-h">' + e(P.h) + '</p><p class="ezp-s">' + e(P.s) + (P.pace ? ' · <b>' + e(P.pace) + '</b>' : '') + '</p>' +
      (P.flip ? '<p class="ezp-f">↔ ' + e(P.flip) + '</p>' : '') + (P.duel ? '<p class="ezp-f">🥊 ' + e(P.duel) + '</p>' : '') +
      '<span class="ez-nt">' + (P.wait === P.n ? P.n + '곳 모두 아직 선 아래' : P.n + '곳 중 ' + P.wait + '곳 선 아래') + '(미국은 S&P500·나스닥100 한 묶음)' + (P.full ? ' · ' + P.full + '곳 다 담음' : '') + ' · 순서 = 다시 사는 선까지 남은 거리(오늘 규칙) · 예측·확률 아님</span></div>';
  }
  function edgeRow(x){
    var up = x.dir === "up";
    var t1 = up ? (x.over ? "선을 넘었어요" : n0(x.line) + "까지 " + x.d.toFixed(1) + "% 남음") : (x.d < 0 ? "선 아래로 " + Math.abs(x.d).toFixed(1) + "%" : n0(x.line) + "보다 " + x.d.toFixed(1) + "% 위");
    var t2 = up ? (x.hold ? "넘어서 " + x.hold : x.over ? "오늘 종가로 확인되면" : "넘으면") + " 주식 " + x.fr + "% → " + x.to + "%" : "종가가 그 아래면 주식 " + x.fr + "%" + (x.to != null ? " → " + x.to + "%" : "를 줄여요");
    return '<button type="button" class="ezq-r q' + x.dir + '" data-ezrace="' + e(x.key) + '"><i aria-hidden="true">' + (up ? "↑" : "↓") + '</i><span><b>' + e(x.name) + '</b><small>' + e(t2) + '</small></span><em>' + e(t1) + '</em></button>';
  }
  function edgeHtml(E){
    return "";   // 🧹 12/3 21:07 사용자 「오늘 바뀔 수 있는 거 이거 빼자 · 더 복잡해 보여」 — 🚧 카드(종가 다이얼 포함) 안 그림 · 되돌리려면 이 줄 지우기
    var G = E.edges, all = G ? G.hot.concat(G.warm, G.far) : []; if (!all.length) return pickHtml(E);
    var ar = function(x){ return (x.dir === "up" ? "↑" : "↓") + Math.abs(x.d).toFixed(1) + "%"; };
    var head = G.hot.length ? "오늘 종가에 바뀔 수 있는 곳 " + G.hot.length + "곳" : "오늘 바뀔 곳은 없어요 · 가장 가까운 곳은 " + all[0].name + " " + ar(all[0]);
    return '<div class="say-sh ezp ezq no-clp"><div class="ezp-k">🚧 오늘 바뀔 수 있는 곳 <small>선까지 1.5% 안 · 규칙상</small></div><p class="ezp-h">' + e(head) + '</p>' +
      G.hot.map(edgeRow).join("") +
      (G.warm.length ? '<div class="ezq-l"><em>다가옴 <small>5% 안</small></em><span>' + G.warm.map(function(x){ return '<button type="button" class="q' + x.dir + '" data-ezrace="' + e(x.key) + '">' + e(x.name) + ' <b>' + ar(x) + '</b></button>'; }).join("") + '</span></div>' : '') +
      (G.far.length ? '<div class="ezq-l far"><em>멀다 <small>' + G.far.length + '곳</small></em><span>' + G.far.map(function(x){ return e(x.name) + " " + Math.abs(x.d).toFixed(1); }).join(" · ") + '</span></div>' : '') +
      '<span class="ez-nt">↑ 넘으면 늘리는 선 · ↓ 내려가면 줄이는 선 · 종가 기준 · 시장마다 규칙이 달라 같은 거리라도 몫은 달라요 · 예측 아님</span></div>';
  }
  function man(p){ return Math.round(100 + p) + "만원"; }
  function bookHtml(E){
    var B = E.book; if (!B) return "";
    var h = '<div class="say-sh ezk no-clp"><div class="say-shh"><b>📒 규칙 통장</b><span>100만원으로 · 실제 지나온 숫자</span></div>';
    if (B.port){ var P = B.port;
      h += '<div class="ezk-p"><span class="me"><small>💼 기본 포트</small><b>' + man(P.ret) + '</b></span>' + (P.spy != null ? '<span><small>S&P500</small><b>' + man(P.spy) + '</b></span>' : '') + (P.kospi != null ? '<span><small>코스피</small><b>' + man(P.kospi) + '</b></span>' : '') + '</div>' +
        '<span class="ez-nt">' + e(md(P.from)) + '에 100만원 → ' + e(md(P.to)) + ' 종가 · 포트 탭과 같은 숫자</span>'; }
    if (B.rows.length){
      var bad = B.rows.filter(function(r){ return Math.round(100 + r.rule) < Math.round(100 + r.hold); }).length;
      h += '<button type="button" class="say-l ezk-t' + (BKOPEN ? " on" : "") + '" data-ezbk="1" aria-expanded="' + BKOPEN + '"><b>' + B.rows.map(function(r){ return r.name; }).join("·") + ' 현금 전환 뒤</b><span>' + (bad === B.rows.length ? "지금은 규칙이 뒤져요" : bad ? "규칙이 뒤진 곳 " + bad : "규칙이 앞서요") + '</span><i>' + (BKOPEN ? "▴" : "▾") + '</i></button>';
      if (BKOPEN) h += B.rows.map(function(r){
        var a = Math.round(100 + r.rule), b = Math.round(100 + r.hold), df = a - b;
        return '<div class="ezk-r"><b>' + e(r.name) + '</b> <small>' + e(md(r.since)) + ' ' + (r.share <= 0 ? "전부 현금으로" : "주식 " + r.share + "%로") + ' · 지수 ' + n0(r.c0) + ' → ' + n0(r.px) + ' (' + sg(r.hold) + ')</small>' +
          '<p>규칙 <b>' + a + '만원</b> · 그냥 보유 <b>' + b + '만원</b> → <b class="' + (df < 0 ? "dn" : df > 0 ? "up" : "") + '">' + (df === 0 ? "같아요" : "규칙이 " + Math.abs(df) + "만원 " + (df < 0 ? "뒤져요" : "앞서요")) + '</b></p>' +
          (r.big && Math.abs(r.big.h - r.big.r) >= 3 ? '<small>같은 꼴 장에서 2년 안에 크게 잃은 비율 — 그냥 보유 ' + r.big.h + '% · 규칙 ' + r.big.r + '%</small>' : '') + '</div>'; }).join("") +
        '<span class="ez-nt">뒤진 것도 그대로 적어요 · 규칙은 더 벌기보다 크게 잃지 않으려는 것 · 현금 이자는 뺀 숫자 · 지금까지의 결과이며 앞날 보장 아님 · 다른 시장은 바꾼 날 종가 기록이 쌓이면 추가</span>';
    }
    h += '<button type="button" class="say-l" data-go="tm"><b>📼 타임머신으로 되감기</b><span>그날 한 말 → 그 뒤 실제</span><i>›</i></button>';
    h += '</div>';
    return h;
  }
  var BKOPEN = false;
  var IXOPEN = false; try { IXOPEN = localStorage.getItem("ez_ixopen") === TD(); } catch(_) {}
  function raceHtml(E){
    var R = E.race || []; if (!R.length) return "";
    var mx = Math.max(10, Math.min(45, Math.max.apply(null, R.map(function(x){ return Math.max(x.dist || 0, x.d0 || 0); })) * 1.05));
    var X = function(d){ return Math.max(1.5, Math.min(100, 100 - Math.max(0, d) / mx * 100)); };
    var h = '<div class="say-sh ezr no-clp"><div class="say-shh"><b>🏁 선까지 경주</b><span>꼬리 = 오늘 아침 자리</span></div>';
    h += R.map(function(x, i){
      var cur = x.full ? 100 : X(x.dist), pv = x.d0 != null && !x.full ? X(x.d0) : null, a = pv == null ? cur : Math.min(cur, pv), b = pv == null ? cur : Math.max(cur, pv);
      var tag = x.full ? "✓ 다 담음" : x.over ? "선 넘음" : x.dist.toFixed(1) + "%";
      return '<button type="button" class="ezr-r' + (i === 0 || (x.over) ? " top" : "") + (x.full ? " full" : "") + '" data-ezrace="' + e(x.key) + '">' +
        '<span class="ezr-n"><b>' + e(x.name) + '</b><small>' + (x.share == null ? "–" : "주식 " + x.share + "%") + '</small></span>' +
        '<span class="ezr-t"><i class="ezr-fin"></i>' + (pv != null && Math.abs(cur - pv) > 0.4 ? '<i class="ezr-tl ' + (pv < cur ? "up" : "dn") + '" style="left:' + a + '%;width:' + (b - a) + '%"></i><i class="ezr-ghost" style="left:' + pv + '%"></i>' : '') +
        '<i class="ezr-dot l' + (x.lv == null ? 0 : x.lv) + '" style="left:' + cur + '%"></i></span>' +
        '<span class="ezr-v">' + tag + (x.days != null ? '<small>~' + x.days + '일</small>' : '') + '</span></button>';
    }).join("");
    h += '<span class="ez-nt">오른쪽 끝 🏁 = 그 시장의 다시 사는 선(50일선·200일선) · 점 색 = 바닥 단계 · 「~n일」= 계기판이 계산한 선과 만나는 날(📏 언제 다시 사나와 같은 값) · 줄을 누르면 13곳 한 판에서 자세히</span></div>';
    return h;
  }
  function gridHtml(E){
    var G = gridSorted(E.grid); if (!G.length) return "";
    var h = '<div class="say-sh ez-g"><div class="say-shh"><b>🧮 13곳 한 판</b><span>칸 머리를 누르면 줄 세움</span></div>' +
      '<div class="ezg-s" role="tablist">' + GSN.map(function(n, i){ return '<button type="button" role="tab" aria-selected="' + (i === GS) + '" class="' + (i === GS ? "on" : "") + '" data-ezgs="' + i + '">' + n + '</button>'; }).join("") + '</div>' +
      '<div class="ezg-r ezg-h" aria-hidden="true"><span>시장</span><span data-ezgs="1">오늘</span><span data-ezgs="2">주식 몫</span><span data-ezgs="3">바닥</span><span data-ezgs="4">🎲6개월</span></div>';
    h += G.map(function(r){
      var open = !!GX[r.key], sub = r.big || open;
      var shv = r.share == null ? "–" : r.share + "%", lvd = r.lv == null ? '<em class="ezg-na">–</em>' : [0, 1, 2, 3].map(function(i){ return '<i class="' + (i === r.lv ? "now l" + i : i < r.lv ? "past" : "") + '"></i>'; }).join("");
      var line = '<button type="button" class="ezg-r' + (r.big ? " big" : "") + (open ? " open" : "") + '" data-ezgx="' + e(r.key) + '" aria-expanded="' + open + '">' +
        '<span class="ezg-n"><b>' + e(r.name) + '</b>' + (r.lv != null ? '<small>' + LVI[r.lv] + ' ' + ["아직 아님", "바닥 근처", "가능성 높아짐", "다지는 중"][r.lv] + '</small>' : '') + '</span>' +
        '<span class="ezg-c ' + (Math.abs(r.chg || 0) < 0.05 ? "" : cl(r.chg)) + '">' + (r.chg == null ? "–" : sg(r.chg)) + (r.day ? '<i>' + e(r.day) + '</i>' : '') + '</span>' +
        '<span class="ezg-sh"><b>' + shv + '</b><u><i style="width:' + Math.max(0, Math.min(100, r.share || 0)) + '%"></i></u>' + (r.share > 0 && edgeKey(r.key) ? '<small class="ezg-eg" title="선에 걸침">선 걸침</small>' : '') + '</span>' +
        '<span class="ezg-lv">' + lvd + '</span>' +
        '<span class="ezg-p">' + (r.up6 == null ? "–" : '<b>' + Math.round(r.up6) + '%</b><small>이익 확률</small>') + '</span></button>';   /* 🩹 12/7 사용자 「맨 뒤 퍼센트 헷갈려」 — 줄마다 뜻을 붙임 */
      var more = "";
      if (sub){
        more = '<div class="ezg-x">' + (r.when ? '<span class="ez-wh"><em>🔓 ' + (r.share != null && r.share >= 100 ? "줄이는 때" : "다시 사는 때") + '</em> ' + e(r.when) + (r.avg ? ' <small>(' + e(r.avg) + ')</small>' : '') + '</span>' : '') +
          (r.far ? '<span class="ez-far">' + e(r.far) + (r.us ? ' · S&P500·나스닥100 한 묶음 규칙' : '') + '</span>' : '') + (r.share > 0 && edgeKey(r.key) ? '<span class="ez-far ezg-egt">🪢 ' + e(edgeKey(r.key).tip) + '</span>' : '') + (r.big && !open ? duelOne(r) : '');
        if (open) more += (r.up6 != null ? '<span class="ez-far">🎲 같은 바닥 판정이던 날 100만원 넣고 6개월' + (r.r6 != null ? ' — 평균 <b>' + won(r.r6) + '</b>' : '') + (r.m6 != null ? ' · 도중에 ' + won(r.m6) + '까지 견딤' : '') + ' · 10번 중 ' + Math.round(r.up6 / 10) + '번 이익' + (r.broke != null ? ' · ' + Math.round(r.broke / 10) + '번은 저점을 또 깸' : '') + (r.n6 ? ' <small>(' + r.n6 + '번' + (r.yrs ? ' · 서로 다른 해 ' + r.yrs + '번' : '') + (r.pool ? ' · 13곳 합침' : '') + ')</small>' : (r.pool ? ' <small>(13곳 합침)</small>' : '')) + '</span>' : '') + duelHtml(r) +
          '<span class="ezg-go" data-saygo="rule" role="button">판정 자세히 ›</span>';
        more += '</div>';
      }
      return line + more;
    }).join("");
    h += '<span class="ez-nt">🎲 이익 확률 = 과거에 지금과 같은 바닥 판정이던 날 사서 6개월 들고 갔을 때 이익 본 비율 (72% = 10번 중 7번 이익) · 과거 비율이며 앞날 보장 아님 · 줄을 누르면 자세히</span></div>';
    return h;
  }
  function cells10(sh){ var h = ""; for (var i = 0; i < 10; i++){ var f = sh == null ? 0 : Math.max(0, Math.min(1, (sh - i * 10) / 10)); h += '<i' + (f >= 1 ? ' class="on"' : f > 0 ? ' class="hf"' : '') + '></i>'; } return h; }
  function heroHtml(M){
    var E = easy(M); M.easy = E; window.__ezE = E;   // 🎚 12/2 A12/2-1 종가 다이얼(dial.js)이 같은 숫자를 씀
    var h = '<div class="say-top"><span>' + e(M.when) + '</span></div>' +
      '<div class="say-head ez w-' + M.word_key + '"><div class="ez-hd"><span class="ez-ic" aria-hidden="true">' + E.icon + '</span><div><p class="say-h1">' + e(E.h1) + '</p><p class="ez-h2">' + e(E.h2) + '</p></div></div>' +
      '<div class="say-bd"><b>' + e(M.word) + '</b><span>' + e(E.why || "") + (E.brain ? ' · 🧠 두뇌' : '') + '</span></div>' + (E.num ? '<p class="say-num">' + e(E.num) + '</p>' : '') + (E.todo ? '<p class="say-num">👉 ' + e(E.todo) + '</p>' : '') + '</div>';
    if (M.tiles.length) h += '<div class="say-ts">' + M.tiles.map(function(t){ return '<div><small>' + e(t.n) + (M.isT ? '' : ' · 지난 장') + '</small><p><b class="' + cl(t.chg) + '">' + sg(t.chg) + '</b><em>' + e(t.v) + '</em></p></div>'; }).join("") + '</div>';
    var IXO = (E.ix || []).filter(function(x){ return !(M.tiles.length && (x.key === "kospi" || x.key === "kosdaq")); });
    if (IXO.length){ var iu = IXO.filter(function(x){ return x.chg > 0.05; }).length, idn = IXO.filter(function(x){ return x.chg < -0.05; }).length;
      h += '<button type="button" class="say-l say-ixt' + (IXOPEN ? " on" : "") + '" data-ezix="1" aria-expanded="' + IXOPEN + '"><b>나머지 ' + IXO.length + '곳</b><span>오른 곳 ' + iu + ' · 내린 곳 ' + idn + '</span><i>' + (IXOPEN ? "▴" : "▾") + '</i></button>'; }
    if (IXO.length && IXOPEN) h += '<div class="say-ix" data-saygo="rule">' + IXO.map(function(x){ return '<span><small>' + e(x.name) + '</small><b class="' + (Math.abs(x.chg || 0) < 0.05 ? "" : cl(x.chg)) + '">' + (x.chg == null ? "–" : sg(x.chg)) + (x.day ? '<i>' + e(x.day) + '</i>' : '') + '</b></span>'; }).join("") + '</div>';
    h += edgeHtml(E);
    /* 🧹 12/16 ⑥ 💼 기본 포트 100만원 — 처음엔 한 줄(주식·금·현금 금액) · 누르면 펼침(연 상태는 그날만) */
    if (E.mix){ var m = E.mix, mt = /기본 포트/.test(m.src) ? "💼 기본 포트 100만원" : "💰 100만원이 있다면";
      h += '<button type="button" class="say-l ez-mix ez-mixc' + (MIXOPEN ? " on" : "") + '" data-ezmix="1" aria-expanded="' + MIXOPEN + '"><b>' + mt + '</b><span>주식 ' + m.stock + (m.gold > 0 ? ' · 금 ' + m.gold : '') + ' · 현금 ' + m.cash + '만원</span><i aria-hidden="true">' + (MIXOPEN ? "▴" : "▾") + '</i></button>'; }
    if (E.mix && MIXOPEN){ var m = E.mix;
      h += '<button type="button" class="say-sh ez-mix" data-saynav="port" data-j="1"><span class="say-shh"><b>' + (/기본 포트/.test(m.src) ? "💼 기본 포트 100만원" : "💰 100만원이 있다면") + '</b><span>' + e(/기본 포트/.test(m.src) ? "미국 주식·금·현금" : m.src) + '</span></span>' +
        '<span class="ez-bar" role="img" aria-label="주식 ' + m.stock + ' 금 ' + m.gold + ' 현금 ' + m.cash + '">' + (m.stock > 0 ? '<i class="zs" style="flex:' + m.stock + '"></i>' : '') + (m.gold > 0 ? '<i class="zg" style="flex:' + m.gold + '"></i>' : '') + (m.cash > 0 ? '<i class="zc" style="flex:' + m.cash + '"></i>' : '') + '</span>' +
        '<span class="ez-lg"><span><i class="zs"></i>주식 <b>' + m.stock + '만원</b></span>' + (m.gold > 0 ? '<span><i class="zg"></i>금 <b>' + m.gold + '만원</b></span>' : '') + '<span><i class="zc"></i>현금 <b>' + m.cash + '만원</b></span></span>' +
        (/기본 포트/.test(m.src) ? '<span class="ez-two">이 칸 = 미국 주식과 금만 담는 💼 기본 포트 · 13곳에 나눠 담는 답은 위 🧾 주문서 › 🔻 새 돈이면</span>' : '') +
        (E.next ? '<span class="ezn"><span class="ezn-k">주식 몫은 이렇게 늘어나요</span>' + E.next.steps.map(function(t){ return '<span class="ezn-s' + (t.now ? " now" : "") + '"><b>' + t.v + '만원</b><small>' + e(t.t) + '</small></span>'; }).join('<i aria-hidden="true">→</i>') + '</span>' +
          '<span class="ez-nt">「미국 절반」 = 평소 몫 ' + Math.round(E.next.raw * 2) + '의 절반 ' + (Math.round(E.next.raw * 10) / 10) + (E.next.sc < 0.97 ? ' → 요즘 많이 흔들려 ×' + E.next.sc.toFixed(2) + ' = ' + m.stock : '') + ' · 규칙 그대로 계산(예측 아님)</span>'
          : '<span class="ez-nt">' + (m.cash >= 50 ? "절반 넘게 현금으로 쉬고 있어요 — 오르는 장일 때보다 주식을 많이 줄여 둔 상태예요" : m.stock >= 70 ? "대부분 주식에 들어가 있어요" : "주식과 현금을 나눠 들고 있어요") + (/미국 기본 포트/.test(m.src) && m.cash >= 20 ? " · 미국 규칙은 주식이지만 요즘 많이 흔들려 일부를 현금으로 쉬게 했어요" : "") + '</span>') + '</button>'; }
    h += bookHtml(E);
    var GH = gridHtml(E), FO = !!GH && !!(E.pick || (E.race && E.race.length));
    if (FO) h += '<button type="button" class="say-l ezg-old' + (GOPEN ? " on" : "") + '" data-ezgopen="1" aria-expanded="' + GOPEN + '"><b>🧮 13곳 한 판 · 🏁 경주</b><span>등락·주식 몫·바닥·🎲 이익 · 맞대결</span><i>' + (GOPEN ? "▴" : "▾") + '</i></button><div class="ezg-fold"' + (GOPEN ? '' : ' hidden') + '>' + raceHtml(E);
    else h += raceHtml(E);
    if (GH) h += GH + '<button type="button" class="say-l ezg-old' + (GOLD ? " on" : "") + '" data-ezgold="1" aria-expanded="' + GOLD + '"><b>시장별 자세히</b><span>주식 10칸 · 바닥 점검 (예전 화면)</span><i>' + (GOLD ? "▴" : "▾") + '</i></button><div class="ezg-oldb"' + (GOLD ? '' : ' hidden') + '>';
    h += '<div class="say-sh"><div class="say-shh"><b>시장마다 주식을 얼마나?</b><span>■ 한 칸 = 10%</span></div>' + E.rows.map(function(r){
      return '<button type="button" class="say-r ez-r" data-saygo="rule" data-j="1"><span class="say-rn"><b>' + e(r.name) + ' <small>' + e(r.gloss) + '</small></b><strong>' + e(r.lab) + '</strong></span>' +
        '<span class="ez-c10">' + cells10(r.share) + '</span>' +
        (r.when ? '<span class="ez-wh"><em>🔓 다시 사는 때</em> ' + e(r.when) + (r.avg ? ' <small>(' + e(r.avg) + ')</small>' : '') + '</span>' : '') +
        (r.far ? '<span class="ez-far">' + e(r.far) + (r.fut != null ? ' · 밤사이 선물 ' + sg(r.fut) : '') + '</span>' : '') + '</button>'; }).join("") +
      ((E.rows2 || []).length ? '<div class="ez-sub">일본 · 중국 · 홍콩 · 기술 지수 <small>그 시장만 본다면</small></div>' + E.rows2.map(function(r){
        return '<button type="button" class="say-r ez-r ez-rs" data-saygo="rule" data-j="1"><span class="say-rn"><b>' + e(r.name) + '</b><span class="ez-c10">' + cells10(r.share) + '</span><strong>' + e(r.lab) + '</strong></span>' +
          (r.when ? '<span class="ez-far">🔓 ' + e(r.when) + (r.far ? ' · ' + e(r.far) : '') + '</span>' : '') + '</button>'; }).join("") : '') + '</div>';
    if (E.bot.length) h += '<button type="button" class="say-sh ez-bt" data-saygo="rule" data-j="1"><span class="say-shh"><b>🔦 바닥인가요?</b><span>4단계 중 지금 · 🎲 과거 확률</span></span>' + E.bot.map(function(b){
      return '<span class="ez-b"><span class="ez-bn"><b>' + e(b.name) + '</b><span class="ez-st">' + [0, 1, 2, 3].map(function(i){ return '<i class="' + (i === b.lv ? "now l" + i : i < b.lv ? "past" : "") + '"></i>'; }).join("") + '</span></span>' +
        '<span class="ez-bv">' + LVI[b.lv] + ' ' + LVT[b.lv] + '</span><span class="ez-bs">' + e(b.t) + (b.brain ? ' · 🧠' : '') + '</span>' + (b.prob ? '<span class="ez-pb">' + b.prob + '</span>' : '') + '</span>'; }).join("") +
      (E.bot2 || []).map(function(b){
        return '<span class="ez-b ez-bc"><span class="ez-bn"><b>' + e(b.name) + ' <small>' + LVI[b.lv] + ' ' + e(b.t) + '</small></b><span class="ez-st">' + [0, 1, 2, 3].map(function(i){ return '<i class="' + (i === b.lv ? "now l" + i : i < b.lv ? "past" : "") + '"></i>'; }).join("") + '</span></span>' +
          (b.prob ? '<span class="ez-pb">' + b.prob + '</span>' : '') + '</span>'; }).join("") +
      (E.cav ? '<span class="ez-nt">' + e(E.cav) + '</span>' : '') + '</button>';
    if (GH) h += '</div>';
    if (FO) h += '</div>';
    h += '<button type="button" class="say-cta" data-saysend="1">📨 이 화면 고객에게 한 장</button>';
    if (M.why.length) h += '<div class="say-why"><div class="say-shh"><b>' + e(M.whyTitle) + '</b><span>업종은 오늘 하루 기준</span></div>' + (E.bwhy ? '<div class="say-w say-bw"><small>🧠 한 줄 이유</small><p>' + e(E.bwhy) + '</p></div>' : '') + M.why.map(function(w){ return '<div class="say-w"' + (w.go ? ' data-ezgo="' + w.go + '"' : '') + '><small>' + e({"강한 업종": "잘 나간 업종", "약한 업종": "부진한 업종", "돈 몰린 종목": "돈이 몰린 회사"}[w.k] || w.k) + '</small><p>' + w.h + '</p></div>'; }).join("") + '</div>';
    return h;
  }
  /* 🪜 11/24 사용자 「막대그래프보다 좀 더 직관적으로 · 0·50·100% 는 너무 성의 없지 않니」 — 몫 하나만 보여 주던 막대 → 규칙이 밟는 계단 전체(지금 칸 · 다음 칸까지 남은 거리 · 어제보다 얼마나 다가왔나) + 같은 꼴 장의 이익 확률 */
  function dTxt(d){ return d == null ? "" : d > 0.05 ? "+" + d.toFixed(1) + "% 남음" : "넘음"; }
  function stepRow(r){
    var S = r.steps && r.steps.length ? r.steps : [{share: r.share, cond: "", now: true}], ci = 0;
    S.forEach(function(t, i){ if (t.now) ci = i; });
    var nx = S.filter(function(t, i){ return i > ci && t.dist != null; })[0], dn = S.filter(function(t, i){ return i < ci && t.dir === "down" && t.dist != null; })[0];
    var cells = S.map(function(t, i){
      var cls = i === ci ? "now" : i < ci ? (t.dir === "down" ? "dn" : "past") : "next";
      return '<span class="sp-c ' + cls + '"><b>' + (t.share == null ? "–" : t.share + "%") + '</b><small>' + (i === ci ? "지금" : t.dead ? "해당 없음" : t.dist != null ? (t.dist > 0.05 ? "+" + t.dist.toFixed(1) + "%" : "넘음") : "") + '</small></span>' + (i < S.length - 1 ? '<i class="sp-a' + (i + 1 === ci && t.dir === "down" ? " back" : "") + '"></i>' : '');
    }).join("");
    var go = nx ? '<p class="sp-go"><span class="sp-up">↑ 다음</span>' + e(nx.cond) + ' → <b>주식 ' + nx.share + '%</b>' + (nx.dprev != null ? ' <small>어제 +' + nx.dprev.toFixed(1) + '% → 오늘 ' + e(dTxt(nx.dist)) + '</small>' : '') + (r.fut != null && r.key === "us" ? ' <small>밤사이 선물 ' + sg(r.fut) + '</small>' : '') + '</p>' : '';
    var dw = dn ? '<p class="sp-go dnl"><span class="sp-dn">↓ 반대로</span>' + e(dn.cond) + '</p>' : r.dead ? '<p class="sp-go dnl">🕳 ' + e(r.dead) + '</p>' : '';
    var od = r.odds ? '<p class="sp-od">같은 꼴 장에서 2년 뒤 이익 본 비율 <b>규칙대로 ' + r.odds.rule_up + '%</b> · 그냥 들고 가면 ' + r.odds.hold_up + '%' + (r.odds.n && r.odds.n < 12 ? ' <small>(사례 ' + r.odds.n + '번뿐)</small>' : '') + '</p>' : '';
    return '<button type="button" class="say-r" data-saygo="rule" data-j="1"><span class="say-rn"><b>' + e(r.name) + '</b><strong>' + e(r.share_txt) + (r.share > 0 && edgeKey(r.key) ? ' <small class="say-eg">선에 걸침</small>' : '') + '</strong></span>' + (r.share > 0 && edgeKey(r.key) ? '<p class="sp-go say-egt">🪢 ' + e(edgeKey(r.key).tip) + '</p>' : '') +
      (S.length < 2 ? '<p class="sp-go">' + e(r.cond || "") + '</p>' : '<span class="sp" style="grid-template-columns:' + S.map(function(){ return "auto"; }).join(" minmax(10px,1fr) ") + '">' + cells + '</span>') + go + dw + od + '</button>';
  }
  function listHtml(){
    var B = window.__ezBrief ? __ezBrief() : null, kp = S.markets[0] || {}, hit = "", bub = "";
    try { var r = B && B._sc && (B._sc.rows || []).filter(function(x){ return x.k === "report"; })[0]; if (r && r.n) hit = "예고 적중 " + r.rate + "%"; } catch(x) {}
    try { var CK = B && B._bub && window.__bubClock ? __bubClock(B._bub) : null; if (CK) bub = "버블 시계 " + CK.label; } catch(x) {}
    var R = [["hero", "판정 자세히 · 언제 다시 사나", kp.line ? kp.line_name + " " + n0(kp.line) : ""], ["mo", "오늘 아침 30초", "카드 5장"], ["rows", "오늘 한 줄씩", hit || "뉴스 · 달라진 것"], ["more", "하락장 계기판 · 버블 시계 · 확률판", bub || "자세히"], ["jm", "할 수 있는 일 · 섹터 지도 · 연구실", "아래 탭과 같아요"]];
    return '<div class="say-shh"><b>근거 더 보기</b><span>누르면 그 자리에서 열려요</span></div>' + R.filter(function(x){ return x[0] !== "mo" || document.getElementById("mo19"); }).map(function(x){
      return '<button type="button" class="say-l' + (OPEN[x[0]] ? " on" : "") + '" data-saytog="' + x[0] + '" aria-expanded="' + (OPEN[x[0]] ? "true" : "false") + '"><b>' + x[1] + '</b><span>' + e(x[2]) + '</span><i>' + (OPEN[x[0]] ? "▴" : "›") + '</i></button>'; }).join("");
  }
  var LAST = "";
  function draw(){
    var hero = document.getElementById("ezhero"), hb0 = document.getElementById("hmbody"), P = hero ? hero.parentNode : hb0 ? hb0.parentNode : null, box = document.getElementById("sayhero"), lst = document.getElementById("saylist");
    var on = cur() === "home" && EZ() && (!!S || !FAIL) && !!P;   // 자료가 오기 전에도 자리를 먼저 잡음(왔을 때 화면이 밀리지 않게) · 못 받으면 예전 화면으로
    [].forEach.call(document.querySelectorAll(".say-on"), function(x){ if (!on || x !== P) x.classList.remove("say-on", "say-o-hero", "say-o-mo", "say-o-rows", "say-o-jm"); });
    if (!on){ if (box && cur() === "home") box.remove(); if (lst && cur() === "home") lst.remove(); return; }
    P.classList.add("say-on"); ["hero", "mo", "rows", "jm"].forEach(function(k){ P.classList.toggle("say-o-" + k, !!OPEN[k]); });
    if (!box || box.parentNode !== P){ if (box) box.remove(); box = document.createElement("section"); box.id = "sayhero"; box.setAttribute("data-noemo", "1"); P.insertBefore(box, hero || hb0); LAST = ""; }
    if (!lst || lst.parentNode !== P){ if (lst) lst.remove(); lst = document.createElement("section"); lst.id = "saylist"; lst.setAttribute("data-noemo", "1"); P.insertBefore(lst, hero || hb0); }
    /* ⚡ 12/7 「처음 켤 때 느리고 빈 칸만」 — 자료가 오기 전엔 빈 틀 대신 「마지막으로 본 첫 화면」을 흐리게 바로 보여 줌(12시간 안 것만 · 누를 수 없음)
       → 새 자료가 오면 바로 바뀜 · 「⏳ 마지막 화면 · 새로 불러오는 중」 표시 */
    var M = model(); if (!M){ if (!box.firstChild){ var sn = null; try { sn = JSON.parse(localStorage.getItem("say_snap") || "null"); } catch(x) {}
        box.innerHTML = sn && sn.h && Date.now() - sn.t < 12 * 3600e3 ? '<div class="say-snap" aria-hidden="true">' + sn.h + '</div><p class="say-snapt">⏳ ' + (function(d){ return ("0" + d.getUTCHours()).slice(-2) + ":" + ("0" + d.getUTCMinutes()).slice(-2); })(new Date(sn.t + 9 * 3600e3)) + '에 본 화면 · 새로 불러오는 중</p>'
          : '<div class="say-skel"><i></i><i></i><i></i></div>'; } return; }
    // 🩹 12/16 「스크롤 안 된다」 — 이 칸을 통째로 다시 쓰면 다른 파일이 끼워 둔 🧾 주문서(.pb3)·⏱ 본 뒤 띠까지 지워져 화면이 5,000px 줄었다 다시 늘었음 → 빼 두었다 그대로 다시 붙임
    var h = heroHtml(M); if (h !== LAST){ var kp = [].filter.call(box.children, function(c){ return c.classList.contains("pb3") || c.id === "seen-strip" || c.hasAttribute("data-keep"); });
      kp.forEach(function(c){ c.remove(); }); box.innerHTML = h; LAST = h;
      if (kp.length){ var hd_ = box.querySelector(".say-head"), at_ = hd_ ? hd_.nextSibling : null; kp.forEach(function(c){ box.insertBefore(c, at_); }); } if (!SNT || Date.now() - SNT > 60000){ SNT = Date.now(); try { localStorage.setItem("say_snap", JSON.stringify({t: Date.now(), h: h})); } catch(x) {} } }
    if (!S) return; var l = listHtml(); if (lst.__h !== l){ lst.innerHTML = l; lst.__h = l; }
  }
  var FAIL = false, SNT = 0;
  /* 🩹 12/16 손가락으로 내리는 중·관성으로 미끄러지는 중엔 4초마다·자료 도착 때 다시 그리기를 잠깐 미룸(누른 단추는 바로 그림) */
  var BZ = window.__uiBusy || (window.__uiBusy = (function(){ var n = 0, t = 0, o = {passive: true, capture: true};
    addEventListener("touchstart", function(ev){ n = ev.touches ? ev.touches.length : 1; t = Date.now(); }, o);
    ["touchend", "touchcancel"].forEach(function(k){ addEventListener(k, function(ev){ n = ev.touches ? ev.touches.length : 0; t = Date.now(); }, o); });
    ["scroll", "wheel"].forEach(function(k){ addEventListener(k, function(){ t = Date.now(); }, o); });
    return function(){ var a = Date.now() - t; return (n > 0 && a < 8000) || a < 900; }; })()), DQ = 0;
  function drawSoon(){ if (BZ()){ if (!DQ) DQ = setTimeout(function(){ DQ = 0; drawSoon(); }, 400); return; } draw(); }
  function tick(){ if (cur() !== "home"){ draw(); return; } drawSoon(); load().then(function(x){ FAIL = !x; drawSoon(); }, function(){ FAIL = !S; drawSoon(); }); }

  document.addEventListener("click", function(ev){
    if (!ev.target.closest) return;
    var t = ev.target.closest("[data-saytog]");
    if (t){ ev.stopPropagation(); var k = t.dataset.saytog;
      if (k === "more"){ var hb = document.getElementById("hmbody"), op = document.querySelector("#ezmore .ez-open"); if (op){ if (hb && !hb.classList.contains("ez-open")) op.click(); setTimeout(function(){ op.scrollIntoView({block: "start", behavior: "smooth"}); }, 60); } return; }
      OPEN[k] = !OPEN[k]; var lst = document.getElementById("saylist"); if (lst) lst.__h = ""; draw();
      if (OPEN[k]){ var el = document.getElementById({hero: "ezhero", mo: "mo19", rows: "ezrows", jm: "jobmap"}[k]); if (el) setTimeout(function(){ el.scrollIntoView({block: "nearest", behavior: "smooth"}); }, 60); }
      return; }
    var bk_ = ev.target.closest("[data-ezbk]");
    if (bk_){ ev.stopPropagation(); BKOPEN = !BKOPEN; draw(); return; }
    var mx_ = ev.target.closest("[data-ezmix]");
    if (mx_){ ev.stopPropagation(); MIXOPEN = !MIXOPEN; try { localStorage.setItem("ez_mix", MIXOPEN ? TD() : "0"); } catch(_) {} draw(); return; }
    var ix_ = ev.target.closest("[data-ezix]");
    if (ix_){ ev.stopPropagation(); IXOPEN = !IXOPEN; try { localStorage.setItem("ez_ixopen", IXOPEN ? TD() : "0"); } catch(_) {} draw(); return; }
    var gp_ = ev.target.closest("[data-ezgopen]");
    if (gp_){ ev.stopPropagation(); GOPEN = !GOPEN; try { localStorage.setItem("ez_gopen", GOPEN ? TD() : "0"); } catch(_) {} draw(); return; }
    var rc_ = ev.target.closest("[data-ezrace]");
    if (rc_){ ev.stopPropagation(); var rk = rc_.dataset.ezrace; GOPEN = true; GX[rk] = true; draw();
      setTimeout(function(){ var t = document.querySelector('[data-ezgx="' + rk + '"]'); if (t) t.scrollIntoView({block: "center", behavior: "smooth"}); }, 80); return; }
    var gs_ = ev.target.closest("[data-ezgs]");
    if (gs_){ ev.stopPropagation(); GS = +gs_.dataset.ezgs || 0; try { localStorage.setItem("ez_gsort", String(GS)); } catch(_) {} draw(); return; }
    var go_ = ev.target.closest("[data-ezgold]");
    if (go_){ ev.stopPropagation(); GOLD = !GOLD; draw(); return; }
    var gx_ = !ev.target.closest(".ezg-go") && ev.target.closest("[data-ezgx]");
    if (gx_){ ev.stopPropagation(); var kk = gx_.dataset.ezgx; GX[kk] = !GX[kk]; draw(); return; }
    var g = ev.target.closest("[data-saygo]");
    if (g){ ev.stopPropagation(); if (!OPEN.hero){ OPEN.hero = true; var l2 = document.getElementById("saylist"); if (l2) l2.__h = ""; draw(); } var eh = document.getElementById("ezhero"); if (eh) setTimeout(function(){ eh.scrollIntoView({block: "start", behavior: "smooth"}); }, 60); return; }
    var nv = ev.target.closest("[data-saynav]");
    if (nv){ ev.stopPropagation(); try { (window.go || function(){})(nv.dataset.saynav); } catch(x) {} return; }
    var s = ev.target.closest("[data-saysend]");
    if (s){ ev.stopPropagation(); if (window.__onepage && __onepage.sendSay) __onepage.sendSay(); else if (window.__onepage) (__onepage.chooser || __onepage.go)(null); }
  });

  /* ✂️ 12/1 ⑥ 오늘 첫 화면 맨 위에서는 「← 뒤로」가 갈 곳이 없는데 숫자를 가렸음 → 오늘 화면 위쪽(500px 안)에서만 숨김 · 내려가면 다시 보임(맨 위로) · 다른 화면은 11/12 「언제나 뒤로」 그대로 */
  function backFix(){ try { var b = document.getElementById("backbtn"); if (!b) return; var sh = document.getElementById("sheet"), so = !!(sh && sh.getBoundingClientRect().height > 40);
    b.classList.toggle("say-hide", cur() === "home" && EZ() && !!S && !so && (window.scrollY || 0) < 500); } catch(x) {} }
  addEventListener("scroll", function(){ backFix(); }, {passive: true}); setInterval(backFix, 1500);
  function start(){ tick(); setInterval(tick, 4000); try { var q = 0; new MutationObserver(function(){ if (!q) q = setTimeout(function(){ q = 0; drawSoon(); if (cur() === "home" && !S) tick(); }, 120); }).observe(document.getElementById("main") || document.body, {childList: true}); } catch(x) {} addEventListener("hashchange", function(){ setTimeout(tick, 80); }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  var st = document.createElement("style"); st.textContent =
    /* 순서만 바꿈 — 첫 화면 → 한 줄 목록 → 근거 → (열었을 때) 예전 칸 → 나머지는 원래 순서 */
    "html:root:root:root:root body #backbtn.say-hide{display:none!important}.say-on>#jobmap{display:none}.say-on.say-o-jm>#jobmap{display:block;order:3}" +
    ".say-ixt{border:1px solid var(--line)!important;border-radius:12px;background:var(--panel)!important;padding:8px 13px!important;min-height:40px!important}" +
    ".ezq-r{display:flex;width:100%;align-items:center;gap:10px;text-align:left;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:9px 0;cursor:pointer}.ezq-r>i{flex:0 0 30px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:17px;font-weight:900;background:rgba(37,99,235,.12);color:var(--acc)}.ezq-r.qdn>i{background:rgba(240,140,46,.16);color:#c2620a}" +
    ".ezq-r>span{flex:1;min-width:0}.ezq-r b{display:block;font-size:16px;font-weight:900}.ezq-r small{display:block;font-size:12.5px;line-height:1.4;color:var(--sub)}.ezq-r>em{flex:0 0 auto;max-width:44%;text-align:right;font-style:normal;font-size:13.5px;font-weight:800;line-height:1.35}" +
    ".ezq-l{display:flex;gap:8px;align-items:baseline;border-top:1px solid var(--line);padding:8px 0;font-size:13px;line-height:1.6}.ezq-l>em{flex:0 0 64px;font-style:normal;font-weight:800;font-size:12.5px;color:var(--sub)}.ezq-l>em small{display:block;font-weight:500;font-size:11px}.ezq-l>span{flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:6px}.ezq-l.far>span{display:block;color:var(--sub);font-size:12.5px}" +
    ".ezq-l button{font:inherit;font-size:13px;color:var(--text);background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:3px 10px;cursor:pointer;white-space:nowrap}.ezq-l button b{font-weight:900;color:var(--acc)}.ezq-l button.qdn b{color:#c2620a}" +
    ".ezk-p{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:6px 0 2px}.ezk-p>span{display:block;background:var(--panel2);border-radius:12px;padding:7px 10px;min-width:0}.ezk-p small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ezk-p b{display:block;font-size:18px;font-weight:900;white-space:nowrap}.ezk-p .me{background:rgba(37,99,235,.12)}.ezk-p .me b{color:var(--acc)}" +
    ".ezk-t{margin-top:6px}.ezk-r{border-top:1px solid var(--line);margin-top:2px;padding-top:8px;font-size:13px;line-height:1.5}.ezk-r>b{font-size:15px;font-weight:900}.ezk-r small{font-size:12px;color:var(--sub)}.ezk-r p{margin:2px 0}.ezk-r p b{font-weight:900}.ezk-r b.dn{color:var(--down)}.ezk-r b.up{color:var(--up)}" +
    ".ezn{display:flex;flex-wrap:wrap;align-items:stretch;gap:4px 6px;margin-top:10px;padding-top:9px;border-top:1px solid var(--line)}.ezn-k{flex:0 0 100%;font-size:12px;font-weight:800;color:var(--sub)}.ezn-s{flex:1 1 0;min-width:0;background:var(--panel2);border:1px dashed var(--line);border-radius:11px;padding:6px 8px}.ezn-s.now{border:1.5px solid var(--acc);background:rgba(37,99,235,.10)}.ezn-s b{display:block;font-size:16px;font-weight:900;white-space:nowrap}.ezn-s small{display:block;font-size:11px;line-height:1.35;color:var(--sub)}.ezn>i{align-self:center;font-style:normal;color:var(--sub);font-size:13px}" +
    ".say-bw p{font-weight:700}" +
    ".say-on{display:flex;flex-direction:column}.say-on>*{order:50;min-width:0}.say-on>#sayhero{order:1}.say-on>#mnbox{order:2}.say-on>#saylist{order:3}.say-on>#ezhero{order:4}.say-on>#mo19{order:5}.say-on>#ezrows{order:6}" +
    /* 🛡 11/24 「불안정」 — 처음 1~2초 동안 내 종목·대형주·이번 주·고객 질문 칸이 펼쳐진 채 그려졌다 접히며 화면이 1,400px 출렁였음 → 접힌 모양으로 먼저 */
    "html[data-ez=easy] #mnbox>section:not(.ez-x)>:not(h3){display:none!important}" +
    ".say-on>#ezhero,.say-on>#mo19,.say-on>#ezrows{display:none}.say-on.say-o-hero>#ezhero,.say-on.say-o-mo>#mo19,.say-on.say-o-rows>#ezrows{display:block}" +
    "#sayhero{margin:0 0 12px;display:flex;flex-direction:column;gap:8px}#sayhero *{letter-spacing:normal;word-break:keep-all}" +
    ".say-top{font-size:12px;line-height:1.3;color:var(--sub);text-align:right;margin:-4px 2px -2px}" +
    ".say-head{background:#0f1e3d;border-radius:18px;padding:13px 16px}.say-bd{display:flex;gap:8px;align-items:center;margin-bottom:6px}" +
    ".say-bd b{font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;background:#fde68a;color:#7a4a00}.say-bd>b{flex:0 0 auto;white-space:nowrap}.say-bd>span{min-width:0}.say-head.w-up .say-bd b{background:#bbf7d0;color:#14532d}.say-head.w-down .say-bd b{background:#fecaca;color:#7f1d1d}" +
    ".say-bd span{font-size:12px;color:#c7d2e5}.say-h1{margin:0;font-size:22px;line-height:1.28;font-weight:900;color:#fff}.say-num{margin:6px 0 0;font-size:13px;line-height:1.45;color:#c7d2e5}" +
    ".say-ts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.say-ts>div{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:7px 13px}.say-ts small{font-size:12px;color:var(--sub)}" +
    ".say-ts p{margin:1px 0 0;display:flex;flex-wrap:wrap;align-items:baseline;column-gap:8px;row-gap:0}.say-ts b,.say-ts em{white-space:nowrap}.say-ts b{font-size:clamp(18px,6vw,22px);font-weight:900}.say-ts b.up,.say-one b.up,.say-w b.up{color:var(--up)}.say-ts b.dn,.say-one b.dn,.say-w b.dn{color:var(--down)}.say-ts em{font-style:normal;font-size:13px;color:var(--sub)}" +
    ".say-sh,.say-why,#saylist{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:11px 15px 4px}.say-why{padding-bottom:6px}#saylist{margin:0 0 12px;padding-bottom:4px}" +
    ".say-shh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px}.say-shh b{font-size:15px;font-weight:900;color:var(--text)}.say-shh span{font-size:12px;color:var(--sub)}" +
    ".say-r{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:8px 0 8px;cursor:pointer}.say-r:first-of-type{border-top:0}" +
    ".say-rn{display:flex;justify-content:space-between;align-items:baseline}.say-rn b{font-size:15px;font-weight:700}.say-rn strong{font-size:17px;font-weight:900}" +
    ".say-bar{display:block;position:relative;height:8px;border-radius:999px;background:var(--panel2);margin:5px 0;overflow:hidden}.say-bar>i{display:block;height:8px;border-radius:999px;background:var(--acc);transition:width .6s}.say-bar.full>i{background:var(--up)}" +
    ".say-bar>u{position:absolute;top:0;bottom:0;width:2px;background:var(--sub);opacity:.7;z-index:1}" +
    ".say-rc{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:12px;line-height:1.4;color:var(--sub)}.say-rc>span{min-width:0}.say-rc em{font-style:normal;font-size:13px;font-weight:800;color:var(--text);text-align:right;flex:0 0 auto;white-space:nowrap}.say-rc small{font-size:11px;font-weight:500;color:var(--sub)}" +
    ".say-one{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:8px 15px;font-size:13px;line-height:1.45}" +
    ".say-cta{display:block;width:calc(100% - 104px);font:inherit;font-size:16px;font-weight:800;color:#fff;background:#2563eb;border:0;border-radius:14px;padding:13px;cursor:pointer}.say-cta:active{transform:scale(.99)}" +
    ".say-w{display:flex;gap:10px;font-size:13px;line-height:1.45;padding:8px 0;border-top:1px solid var(--line)}.say-w small{font-size:13px;color:var(--sub);flex:0 0 78px}.say-w p{margin:0;font-weight:700;flex:1;min-width:0}.say-w u{text-decoration:none}" +
    ".say-l{display:flex;width:100%;align-items:baseline;gap:10px;text-align:left;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:12px 0;cursor:pointer;min-height:44px}" +
    ".say-l b{font-size:14px;font-weight:700;flex:1;min-width:0}.say-l span{font-size:12px;color:var(--sub);flex:0 0 auto}.say-l i{font-style:normal;color:var(--sub);flex:0 0 auto}.say-l.on b{color:var(--acc)}" +
    ".sp{display:grid;align-items:start;margin:8px 0 6px}.sp-c{display:flex;flex-direction:column;align-items:center;min-width:52px}" +
    ".sp-c b{display:block;font-size:14px;font-weight:900;line-height:1;padding:7px 10px;border-radius:999px;border:1.5px solid var(--line);color:var(--sub);background:var(--panel);white-space:nowrap}" +
    ".sp-c small{display:block;margin-top:4px;font-size:11px;font-weight:700;color:var(--sub);white-space:nowrap}" +
    ".sp-c.now b{background:#0f1e3d;border-color:#0f1e3d;color:#fff;font-size:15px;padding:8px 12px}.sp-c.now small{color:var(--text)}" +
    ".sp-c.next b{border-style:dashed;color:var(--text)}.sp-c.next small{color:var(--acc)}.sp-c.dn b{border-style:dashed;color:var(--down)}.sp-c.dn small{color:var(--down)}" +
    ".sp-a{align-self:start;height:2px;margin:15px 4px 0;background:repeating-linear-gradient(90deg,var(--sub) 0 4px,transparent 4px 8px);opacity:.6;position:relative}" +
    ".sp-a::after{content:'';position:absolute;right:-1px;top:-4px;border:5px solid transparent;border-left:7px solid var(--sub);border-right:0}.sp-a.back::after{right:auto;left:-1px;border-left:0;border-right:7px solid var(--sub)}" +
    ".sp-go{margin:2px 0 0;font-size:12.5px;line-height:1.5;color:var(--text);word-break:keep-all}.sp-go b{font-weight:900}.sp-go small{font-size:11.5px;color:var(--sub);white-space:nowrap}" +
    ".sp-up,.sp-dn{display:inline-block;font-size:11px;font-weight:800;border-radius:6px;padding:1px 6px;margin-right:6px;background:rgba(37,99,235,.12);color:var(--acc)}.sp-dn{background:rgba(57,135,229,.10);color:var(--down)}.sp-go.dnl{color:var(--sub)}" +
    ".sp-od{margin:3px 0 0;font-size:11.5px;line-height:1.45;color:var(--sub);word-break:keep-all}.sp-od b{color:var(--text)}" +
    ".say-head.ez{padding:14px 16px}.ez-hd{display:flex;gap:12px;align-items:center;margin-bottom:10px}.ez-ic{font-size:40px;line-height:1;flex:0 0 auto}.say-head.ez .say-h1{font-size:20px;line-height:1.32}.ez-h2{margin:3px 0 0;font-size:16px;line-height:1.4;font-weight:800;color:#fde68a}.say-head.ez.w-up .ez-h2{color:#bbf7d0}.say-head.ez.w-down .ez-h2{color:#fecaca}.say-head.ez .say-bd{margin:0}.say-head.ez .say-num{font-size:13.5px;line-height:1.55}" +
    "button.say-sh{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;padding-bottom:11px}.say-sh .say-shh{display:flex}" +
    ".ez-bar{display:flex;height:26px;border-radius:9px;overflow:hidden;margin:8px 0 9px;gap:2px}.ez-bar i{display:block;min-width:6px}.ez-bar .zs,.ez-lg i.zs{background:var(--acc)}.ez-bar .zg,.ez-lg i.zg{background:#d9a520}.ez-bar .zc,.ez-lg i.zc{background:var(--line)}" +
    ".ez-two{display:block;margin-top:7px;font-size:11.5px;color:var(--sub);line-height:1.45;text-align:left;word-break:keep-all}" +
    ".ez-lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14px;color:var(--text)}.ez-lg>span{white-space:nowrap}.ez-lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}.ez-lg b{font-weight:900}" +
    ".say-ix{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px}.say-ix>span{display:block;background:var(--panel);border:1px solid var(--line);border-radius:11px;padding:5px 7px;min-width:0}.say-ix small{display:block;font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.say-ix b i{display:block;font-style:normal;font-size:10.5px;font-weight:500;color:var(--sub);margin-left:0;line-height:1.25;overflow:hidden;text-overflow:ellipsis}" +
    ".say-ix b{display:block;font-size:14px;font-weight:800;white-space:nowrap}.say-ix b.up{color:var(--up)}.say-ix b.dn{color:var(--down)}" +
    ".ez-sub{margin:10px 0 2px;padding-top:9px;border-top:1px solid var(--line);font-size:12.5px;font-weight:800;color:var(--sub)}.ez-sub small{font-weight:500;margin-left:4px}" +
    ".ez-rs{padding-top:7px!important;padding-bottom:7px!important}.ez-rs .say-rn{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;align-items:center;column-gap:8px}.ez-rs .say-rn b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ez-rs .say-rn strong{font-size:13px!important;white-space:nowrap;min-width:74px;text-align:right}" +
    ".ez-rs .ez-c10{margin:0;gap:2px}.ez-rs .ez-c10 i{height:10px;border-radius:3px}.ez-rs .ez-far{margin-top:3px;font-size:12px}" +
    ".ez-pb{display:block;margin-top:3px;font-size:12.5px;line-height:1.5;color:var(--text);word-break:keep-all}.ez-pb b{font-weight:900}.ez-pb i{font-style:normal;font-size:11px;color:var(--sub)}" +
    ".ez-bc{padding:7px 0 6px}.ez-bc .ez-bn b{font-size:14px;min-width:0;word-break:keep-all}.ez-bc .ez-bn b small{font-size:12px;font-weight:600;color:var(--sub);margin-left:3px;white-space:nowrap}.ez-bc .ez-st i{width:18px;height:8px}.ez-bc .ez-bn{gap:8px}.ez-bc .ez-st{flex:none}" +
    ".ez-nt{display:block;margin-top:7px;font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".ez-r .say-rn b small{font-size:11.5px;font-weight:500;color:var(--sub);margin-left:4px}.ez-r .say-rn strong{font-size:15px}" +
    ".ez-c10{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;margin:7px 0 7px}.ez-c10 i{display:block;height:16px;border-radius:5px;background:var(--panel2);border:1px solid var(--line)}.ez-c10 i.on{background:var(--acc);border-color:var(--acc)}.ez-c10 i.hf{background:linear-gradient(90deg,var(--acc) 50%,var(--panel2) 50%)}" +
    ".ez-wh{display:block;font-size:13.5px;line-height:1.5;color:var(--text);font-weight:700;word-break:keep-all}.ez-wh em{font-style:normal;font-size:11.5px;font-weight:800;color:var(--acc);background:rgba(37,99,235,.12);border-radius:6px;padding:1px 6px;margin-right:4px;white-space:nowrap}.ez-wh small{font-size:11.5px;font-weight:500;color:var(--sub)}.ez-far{display:block;margin-top:2px;font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".ez-b{display:block;padding:9px 0 8px;border-top:1px solid var(--line)}.ez-bt .say-shh+.ez-b{border-top:0;padding-top:4px}.ez-bn{display:flex;justify-content:space-between;align-items:center}.ez-bn b{font-size:15px;font-weight:700}" +
    ".ez-st{display:flex;gap:4px}.ez-st i{display:block;width:26px;height:9px;border-radius:999px;background:var(--panel2);border:1px solid var(--line)}.ez-st i.past{background:var(--sub);border-color:var(--sub);opacity:.45}.ez-st i.now{border-color:transparent}.ez-st i.l0{background:var(--sub)}.ez-st i.l1{background:#f08c2e}.ez-st i.l2{background:#e3b400}.ez-st i.l3{background:#22a05a}" +
    ".ez-bv{display:block;margin-top:4px;font-size:14px;font-weight:800;color:var(--text)}.ez-bs{display:block;font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".say-snap{opacity:.55;pointer-events:none;filter:saturate(.6)}.say-snapt{position:sticky;bottom:90px;margin:8px auto 0;width:max-content;max-width:92%;font-size:12.5px;font-weight:700;color:var(--sub);background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:5px 12px}" +
    ".say-skel{display:flex;flex-direction:column;gap:8px}.say-skel i{display:block;border-radius:18px;background:var(--panel);border:1px solid var(--line);height:150px}.say-skel i:nth-child(2){height:66px}.say-skel i:nth-child(3){height:330px}" +
    ":root[data-ui=light] .say-bar>i{background:#2563eb}" +
    /* 🧮 11/30 13곳 한 판 */
    ".ez-g{padding-bottom:11px}.ezg-s{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;margin:4px -2px 6px;padding:0 2px}.ezg-s::-webkit-scrollbar{display:none}" +
    ".ezg-s button{flex:0 0 auto;font:inherit;font-size:12.5px;font-weight:700;color:var(--sub);background:var(--panel2);border:1px solid var(--line);border-radius:999px;padding:6px 10px;min-height:34px;cursor:pointer;white-space:nowrap}.ezg-s button.on{color:#fff;background:var(--acc);border-color:var(--acc)}" +
    ".ezg-r{display:grid;grid-template-columns:minmax(0,1fr) 58px 50px 42px 58px;/* 🔧 12/7 「이익 확률」·「🎲6개월」 48px 칸 밖 +6~9px → 58px */column-gap:5px;align-items:center;width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:7px 0;min-height:46px;cursor:pointer}" +
    ".ezg-r>span:not(.ezg-n){text-align:right}.ezg-h{min-height:0;padding:2px 0 5px;border-top:0;cursor:default;font-size:11px;color:var(--sub);font-weight:700}.ezg-h span{white-space:nowrap}.ezg-h span[data-ezgs]{cursor:pointer}" +
    ".ezg-n{min-width:0}.ezg-n b{display:block;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ezg-n small{display:block;font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ezg-r.big .ezg-n b{font-size:15px}.ezg-c{font-size:13.5px;font-weight:800;white-space:nowrap}.ezg-c.up{color:var(--up)}.ezg-c.dn{color:var(--down)}.ezg-c i{display:block;font-style:normal;font-size:10px;font-weight:500;color:var(--sub)}" +
    ".ub-eg{color:#b45309;font-weight:800}.ezg-eg{display:block;margin-top:2px;font-size:10px;font-weight:800;line-height:1.2;letter-spacing:-.3px;white-space:nowrap;color:#b45309}.say-eg{font-size:11px;font-weight:800;color:#b45309;margin-left:4px;white-space:nowrap}.ezg-egt,.say-egt{color:#b45309!important;word-break:keep-all}" +
    ".ezg-sh b{display:block;font-size:13.5px;font-weight:900}.ezg-sh u{display:block;height:4px;border-radius:9px;background:var(--panel2);margin-top:3px;overflow:hidden}.ezg-sh u i{display:block;height:4px;background:var(--acc);border-radius:9px}" +
    ".ezg-lv{display:flex;gap:2px;justify-content:flex-end}.ezg-lv i{display:block;width:9px;height:9px;border-radius:999px;background:var(--panel2);border:1px solid var(--line)}.ezg-lv i.past{background:var(--sub);border-color:var(--sub);opacity:.45}.ezg-lv i.now{border-color:transparent}.ezg-lv i.l0{background:var(--sub)}.ezg-lv i.l1{background:#f08c2e}.ezg-lv i.l2{background:#e3b400}.ezg-lv i.l3{background:#22a05a}.ezg-na{font-style:normal;color:var(--sub)}" +
    ".ezg-p{font-size:14px;font-weight:900;white-space:nowrap;text-align:center}.ezg-p>b{display:block;font-weight:900}.ezg-p>small{display:block;font-size:10.5px;font-weight:700;line-height:1.2;white-space:nowrap;color:var(--sub)}.ezg-x{padding:0 0 8px;margin-top:-3px}.ezg-x .ez-wh{font-size:12.5px}.ezg-go{display:inline-block;margin-top:4px;font-size:12.5px;font-weight:800;color:var(--acc);cursor:pointer;padding:4px 0}" +
    ".ezg-d1{display:block;margin-top:4px;font-size:12.5px;line-height:1.5;color:var(--sub);word-break:keep-all}.ezg-d1 b{color:var(--text);font-weight:800}.ezg-d1 small{font-size:11px;white-space:nowrap}" +
    ".ezd{margin:8px 0 2px;padding:10px 12px;border-radius:12px;background:var(--panel2);border:1px solid var(--line)}.ezd-h{font-size:13.5px;font-weight:800;line-height:1.45;word-break:keep-all}.ezd-h small{display:block;font-size:11.5px;font-weight:500;color:var(--sub);margin-top:2px}" +
    ".ezd-r{display:grid;grid-template-columns:minmax(0,1fr) 84px 96px;column-gap:6px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line);font-size:13px}.ezd-r em{font-style:normal;color:var(--sub);word-break:keep-all}.ezd-r b{text-align:right;font-size:14.5px;font-weight:900;white-space:nowrap}.ezd-r b.dn{color:var(--down)}" +
    ".ezd-t{border-top:0;padding:8px 0 2px}.ezd-t b{font-size:11.5px;font-weight:700;color:var(--sub)}.ezd-s{display:block;margin-top:6px;font-size:13.5px;font-weight:800;line-height:1.5;word-break:keep-all}" +
    ".ezp{border:2px solid var(--acc);padding:12px 14px}.ezp-k{font-size:12.5px;font-weight:800;color:var(--acc)}.ezp-k small{font-weight:600;color:var(--sub);margin-left:6px}" +
    ".ezp-h{margin:6px 0 2px;font-size:17px;font-weight:900;line-height:1.4;word-break:keep-all}.ezp-s{margin:0;font-size:14px;line-height:1.55;word-break:keep-all}.ezp-s b{color:var(--acc)}.ezp-f{margin:5px 0 0;font-size:12.8px;line-height:1.5;color:var(--sub);word-break:keep-all}" +
    ".ezr-r{display:grid;grid-template-columns:76px minmax(0,1fr) 64px;/* 🔧 12/7 「✓ 다 담음」 54px 칸 밖 +9px → 64px */column-gap:8px;align-items:center;width:100%;font:inherit;color:inherit;background:none;border:0;border-top:1px solid var(--line);padding:6px 0;min-height:44px;text-align:left;cursor:pointer}" +
    ".ezr-n b{display:block;font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ezr-n small{display:block;font-size:10.5px;color:var(--sub)}.ezr-r.top .ezr-n b{color:var(--acc)}" +
    ".ezr-t{position:relative;height:16px;border-radius:9px;background:var(--panel2);border:1px solid var(--line)}.ezr-fin{position:absolute;right:0;top:-4px;bottom:-4px;width:3px;border-radius:2px;background:repeating-linear-gradient(var(--text) 0 3px,transparent 3px 6px)}" +
    ".ezr-tl{position:absolute;top:6px;height:4px;border-radius:3px}.ezr-tl.up{background:#22a05a}.ezr-tl.dn{background:#e5484d}.ezr-ghost{position:absolute;top:4px;width:8px;height:8px;margin-left:-4px;border-radius:50%;border:1.5px solid var(--sub);background:var(--panel)}" +
    ".ezr-dot{position:absolute;top:1px;width:14px;height:14px;margin-left:-7px;border-radius:50%;border:2px solid var(--panel);box-shadow:0 0 0 1px var(--line)}.ezr-dot.l0{background:var(--sub)}.ezr-dot.l1{background:#f08c2e}.ezr-dot.l2{background:#e3b400}.ezr-dot.l3{background:#22a05a}" +
    ".ezr-v{text-align:right;font-size:13.5px;font-weight:900;white-space:nowrap}.ezr-v small{display:block;font-size:10.5px;font-weight:600;color:var(--sub)}.ezr-r.full .ezr-v{color:#22a05a}.ezg-fold[hidden]{display:none}.ezg-fold{display:flex;flex-direction:column;gap:8px}" +
    ".ezg-old{flex-wrap:wrap;align-items:center;row-gap:2px}.ezg-old b{flex:1 1 auto;white-space:nowrap;font-size:15px}.ezg-old i{order:2}.ezg-old span{order:3;flex:1 0 100%;white-space:normal;line-height:1.45;word-break:keep-all}" +
    ".ezg-r.open{border-bottom:0}.ezg-old{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 14px}.ezg-oldb[hidden]{display:none}.ezg-oldb{display:flex;flex-direction:column;gap:8px}";
  document.head.appendChild(st);
})();
