/* 📦 app.b10.js — tools/bundle.py 가 index.html 의 📦list 목록 순서대로 합친 조각 10/10 (stab.js … shelter.js). 직접 고치지 말 것(원본 .js 를 고치고 다시 합침). */
if(typeof __bs!=="function"){window.__bs=window.__bk=window.__be=function(){};}
__bs(10,107,["stab.js", "tm.js", "selfcheck.js", "harvest.js", "shelter.js"],[4, 52, 271, 328, 372]);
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
__bk(107);
/* ======== tm.js ======== */
/* CH Investing — 📼 타임머신 · 🛡 지킨 돈·놓친 돈 저울 · 🎯 확률 성적표 (12/11 냉정 분석 10차 A2·A4·A5 — 사용자 「A 1,2,4,5 진행」)
   새 판정·새 예측 없음 — 이미 쌓인 기록만 다시 보여 줌:
     · 값 = archive/x/pb_today.json hist 의 날짜 달린 실제 종가(hold_prob_log 의 px 는 장중 값·대신 쓰는 시세가 섞여 안 씀)
     · 그날 앱이 말한 주식 몫 = 서버 hold_prob_log.json(11/20~ · 13곳) + say_log.json(코스피·코스닥·미국) + archive/x/pb_today.json shares_log(12/4~ · 정본 say.json 13곳)  ← 뒤의 것이 우선
     · 🎯 확률 성적표 = scores.json 시황리포트 예고(확률대별 실제) + archive/x/prob_hist.json(오를 확률 내일·일주일)
   계산: 그날 종가의 몫을 다음 기록일 등락에 곱함(현금 이자·비용 뺀 단순 셈) · 100만원/1억은 보기 쉽게 바꾼 것
   화면: go("tm") → hubView/hubInit (tax.js 와 같은 방식) · 🔬 연구실 · 🔎 메뉴 찾기 · 🏠 📒 규칙 통장 안 줄
   첫 화면에 새 칸을 넣지 않음(🧱 첫 화면 4칸 약속) */
(function(){
  var RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nasdaq: "나스닥100", nikkei: "닛케이225", shanghai: "상해종합", shenzhen: "심천성분", hsi: "항셍", hscei: "항셍 H주", star50: "과창판50", chinext: "창업판", hstech: "항셍테크", sox: "미국 반도체"};
  var ORD = ["kospi", "kosdaq", "sp500", "nasdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"];
  var D = null, TAB = "tm", SEL = 0, BUSY = false;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u, ttl){ if (!window.getJSON) return Promise.resolve(null); return getJSON(u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 600000)), {ttl: ttl || 600000}).catch(function(){ return null; }); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function sg(v, d){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function cl(v){ return v > 0.05 ? "up" : v < -0.05 ? "dn" : ""; }
  function won(v){ var a = Math.round(Math.abs(v)); return (v < 0 && a ? "−" : v > 0 && a ? "+" : "") + a.toLocaleString("en-US") + "만원"; }

  /* ── 자료 모으기 ── */
  function build(H, SL, PB, SC, PH, MP, SAY){
    var days = {}, k, hist = PB && PB.hist || {};
    /* 값 = archive/x/pb_today.json hist 의 날짜 달린 실제 종가(최근 40일) — 그날 종가가 없으면(휴장) 그 전 마지막 종가 */
    function pxAt(k, d){ var h = hist[k]; if (!h || !h.d || !h.c) return null; var off = h.c.length - h.d.length, v = null;
      for (var i = 0; i < h.d.length; i++){ if (h.d[i] > d) break; v = h.c[off + i]; } return v > 0 ? v : null; }
    function put(d, k, s){ if (s == null || !NM[k]) return; var px = pxAt(k, d); if (!px) return; (days[d] = days[d] || {})[k] = {s: s, px: px}; }
    (H || []).forEach(function(x){ if (x && x.d) put(x.d, x.k, x.stock); });
    (SL || []).forEach(function(x){ if (!x || !x.date || !x.share) return; var sh = x.share;
      put(x.date, "kospi", sh.kospi); put(x.date, "kosdaq", sh.kosdaq); put(x.date, "sp500", sh.us); put(x.date, "nasdaq", sh.us);
      if (days[x.date]) days[x.date]._word = x.word; });
    var sl = PB && PB.shares_log || {};
    for (var dt in sl) for (k in sl[dt]) put(dt, k, sl[dt][k]);
    if (SAY && SAY.asof && SAY.shares){ for (k in SAY.shares) put(SAY.asof, k, SAY.shares[k]); if (days[SAY.asof]) days[SAY.asof]._word = SAY.word; }
    var dates = Object.keys(days).sort();
    var kick = {}; (MP && MP.kicks || []).forEach(function(x){ if (x && x.date && x.title) kick[x.date] = x; });
    return {days: days, dates: dates, kick: kick, sc: SC, ph: PH};
  }
  /* i번째 기록일부터 끝까지: 규칙(그날 몫 → 다음 기록일 등락) vs 그냥 보유 · 막은 하락/놓친 상승(%p) */
  function walk(k, i){
    var A = D.dates, rule = 1, hold = 1, saved = 0, missed = 0, n = 0, p0 = null, s0 = null, last = null, prev = null;
    for (var j = i; j < A.length; j++){
      var c = D.days[A[j]][k]; if (!c || c.s == null) continue;
      if (prev){ var r = c.px / prev.px - 1, w = Math.max(0, Math.min(1, prev.s / 100));
        rule *= 1 + w * r; hold *= 1 + r; n++;
        if (r < 0) saved += (1 - w) * -r * 100; else missed += (1 - w) * r * 100; }
      else { p0 = c.px; s0 = c.s; }
      prev = c; last = A[j];
    }
    if (!n) return null;
    return {k: k, s0: s0, p0: p0, px: prev.px, last: last, n: n, rule: (rule - 1) * 100, hold: (hold - 1) * 100, saved: saved, missed: missed};
  }
  function verdict(w){
    var r = w.hold;
    if (Math.abs(r) < 1) return {t: "≈ 비슷", c: ""};
    if (w.s0 <= 0) return r < 0 ? {t: "✓ 피했음", c: "ok"} : {t: "✗ 놓쳤음", c: "no"};
    if (w.s0 >= 100) return r > 0 ? {t: "✓ 탔음", c: "ok"} : {t: "✗ 맞았음", c: "no"};
    return {t: w.s0 + "% 담음", c: "half"};
  }

  /* ── 📼 타임머신 ── */
  function tmHtml(){
    var A = D.dates, mx = A.length - 2; if (mx < 0) return '<span class="tm-n">기록이 이틀 이상 쌓이면 보여요</span>';
    if (SEL > mx) SEL = mx; if (SEL < 0) SEL = 0;
    var d = A[SEL], day = D.days[d], rows = [], ok = 0, no = 0, etc = 0, sr = 0, sh = 0, m = 0;
    ORD.forEach(function(k){ var w = walk(k, SEL); if (!w) return; var v = verdict(w); w.v = v; rows.push(w);
      if (v.c === "ok") ok++; else if (v.c === "no") no++; else etc++; sr += w.rule; sh += w.hold; m++; });
    var kk = D.kick[d], h = "";
    h += '<div class="tm-sl"><button type="button" data-tmstep="-1" aria-label="하루 앞으로"' + (SEL <= 0 ? " disabled" : "") + '>◀</button>' +
      '<div class="tm-sd"><b>' + e(md(d)) + '</b><small>그날 앱이 한 말' + (day._word ? " · 「" + e(day._word) + "」" : "") + '</small></div>' +
      '<button type="button" data-tmstep="1" aria-label="하루 뒤로"' + (SEL >= mx ? " disabled" : "") + '>▶</button></div>' +
      '<input type="range" class="tm-rg" min="0" max="' + mx + '" step="1" value="' + SEL + '" aria-label="날짜 되감기">' +
      '<div class="tm-ax"><span>' + e(md(A[0])) + '</span><span>' + e(md(A[mx])) + '</span></div>';
    if (kk) h += '<p class="tm-k"><small>그날 아침 한 줄</small>' + e(kk.title) + '</p>';
    if (m){
      var a = 100 + sr / m, b = 100 + sh / m, df = Math.round(a) - Math.round(b);
      h += '<div class="tm-sum"><div><small>그날 말대로 했다면</small><b>' + Math.round(a) + '만원</b></div><div><small>그냥 다 들고 있었다면</small><b>' + Math.round(b) + '만원</b></div>' +
        '<div class="' + (df > 0 ? "win" : df < 0 ? "lose" : "") + '"><small>차이</small><b>' + (df === 0 ? "같아요" : won(df)) + '</b></div></div>' +
        '<span class="tm-n">' + m + '곳에 100만원씩 · ' + e(md(d)) + ' → ' + e(md(A[A.length - 1])) + ' · ✓ 맞음 ' + ok + ' · ✗ 틀림 ' + no + ' · 그 밖 ' + etc + '</span>';
    }
    h += '<div class="tm-t">' + rows.map(function(w){
      return '<div class="tm-r"><b>' + e(NM[w.k]) + '</b><span class="tm-s">' + (w.s0 <= 0 ? "현금" : w.s0 >= 100 ? "주식 100%" : "주식 " + w.s0 + "%") + '</span>' +
        '<span class="tm-p ' + cl(w.hold) + '">' + sg(w.hold) + '</span><i class="tm-v ' + w.v.c + '">' + w.v.t + '</i></div>'; }).join("") + '</div>' +
      '<span class="tm-n">가운데 숫자 = 그날부터 지금까지 그 지수가 움직인 폭 · 맞은 날도 틀린 날도 그대로 보여요 · 11/20부터 기록 · 지나온 결과이며 앞날 보장 아님</span>';
    return h;
  }

  /* ── 🛡 저울 ── */
  function scHtml(){
    var rows = []; ORD.forEach(function(k){ var w = walk(k, 0); if (w) rows.push(w); });
    if (!rows.length) return '<span class="tm-n">기록이 쌓이면 보여요</span>';
    var S = 0, M = 0, win = 0; rows.forEach(function(w){ S += w.saved; M += w.missed; if (w.rule > w.hold + 0.05) win++; });
    var n = rows.length, sv = S / n * 100, ms = M / n * 100, mx = Math.max.apply(null, rows.map(function(w){ return Math.max(w.saved, w.missed); })) || 1;
    var tilt = Math.max(-9, Math.min(9, (ms - sv) / Math.max(1, sv + ms) * 14));
    var h = '<div class="tm-bal"><div class="tm-beam" style="transform:rotate(' + tilt.toFixed(1) + 'deg)"><span class="l"><small>🛡 막아 준 하락</small><b>' + won(sv).replace(/^[+−]/, "") + '</b></span><span class="r"><small>💸 놓친 상승</small><b>' + won(ms).replace(/^[+−]/, "") + '</b></span></div><i class="tm-piv"></i></div>' +
      '<p class="tm-big ' + (sv > ms ? "win" : sv < ms ? "lose" : "") + '">1억이면 지금까지 <b>' + (Math.round(sv - ms) === 0 ? "비슷해요" : "규칙이 " + won(Math.abs(sv - ms)).replace(/^[+−]/, "") + (sv > ms ? " 앞서요" : " 뒤져요")) + '</b></p>' +
      '<span class="tm-n">' + n + '곳 평균 · ' + e(md(D.dates[0])) + ' → ' + e(md(D.dates[D.dates.length - 1])) + ' · 규칙이 앞선 곳 ' + win + '곳 / ' + n + '곳</span><div class="tm-t">';
    h += rows.sort(function(a, b){ return (b.saved - b.missed) - (a.saved - a.missed); }).map(function(w){
      var net = w.saved - w.missed;
      return '<div class="tm-b"><b>' + e(NM[w.k]) + '</b><span class="tm-bb"><i class="sv" style="width:' + (w.saved / mx * 100).toFixed(0) + '%"></i></span><span class="tm-bb"><i class="ms" style="width:' + (w.missed / mx * 100).toFixed(0) + '%"></i></span>' +
        '<em class="' + (net > 0.05 ? "win" : net < -0.05 ? "lose" : "") + '">' + won(net * 100) + '</em></div>'; }).join("") + '</div>' +
      '<p class="tm-lg"><i class="sv"></i>막아 준 하락 <i class="ms"></i>놓친 상승 · 오른쪽 = 1억 기준 차이</p>' +
      '<span class="tm-n">현금으로 쉰 몫만큼, 지수가 내린 날은 「막아 준 하락」, 오른 날은 「놓친 상승」으로 셈 · 규칙은 더 벌기보다 크게 잃지 않으려는 것 · 현금 이자·비용은 뺀 숫자 · 11/20부터 · 앞날 보장 아님</span>';
    return h;
  }

  /* ── 🎯 확률 성적표 ── */
  function bins(rows, h){
    var B = [[0, .45, "45% 아래"], [.45, .5, "45~50%"], [.5, .55, "50~55%"], [.55, .6, "55~60%"], [.6, 1.01, "60% 위"]], out = [], n = 0, sp = 0, sy = 0;
    rows.forEach(function(r){ var p = r["p" + h], y = r["y" + h]; if (p == null || y == null) return; n++; sp += p; sy += y;
      for (var i = 0; i < B.length; i++) if (p >= B[i][0] && p < B[i][1]){ var o = out[i] = out[i] || {t: B[i][2], n: 0, p: 0, y: 0}; o.n++; o.p += p; o.y += y; break; } });
    return {n: n, say: n ? sp / n * 100 : null, act: n ? sy / n * 100 : null, rows: out.filter(Boolean).map(function(o){ return {t: o.t, n: o.n, say: o.p / o.n * 100, act: o.y / o.n * 100}; })};
  }
  function calRow(t, n, say, act){
    var gap = act - say, thin = n < 8;
    return '<div class="tm-c' + (thin ? " thin" : "") + '"><b>' + e(t) + '</b><span class="tm-cb"><i class="say" style="left:' + Math.max(0, Math.min(100, say)).toFixed(0) + '%"></i><i class="act" style="width:' + Math.max(0, Math.min(100, act)).toFixed(0) + '%"></i></span>' +
      '<em>' + Math.round(act) + '%</em><small>' + n + '번' + (thin ? " · 적음" : Math.abs(gap) <= 7 ? " · 맞음" : gap < 0 ? " · 높게 말함" : " · 낮게 말함") + '</small></div>';
  }
  function calib(){
    var out = {}, P = D.ph && D.ph.rows || [];
    ["1", "5"].forEach(function(h){ out["d" + h] = bins(P, h); });
    return out;
  }
  function calHtml(){
    var h = "", R = null;
    try { (D.sc && D.sc.rows || []).forEach(function(r){ if (r.k === "report" && r.cal) R = r.cal; }); } catch(_) {}
    if (R && R.buckets){
      var bk = R.buckets.filter(function(b){ return b.n > 0; }), big = bk.filter(function(b){ return b.n >= 8; }), off = 0;
      big.forEach(function(b){ off += Math.abs(b.rate - (parseInt(b.bucket, 10) + 5)); });
      h += '<div class="tm-h"><b>📰 아침 시황리포트 예고</b><span>' + R.n + '번 채점</span></div>' +
        '<p class="tm-big">' + (big.length ? "말한 확률과 실제가 평균 <b>" + Math.round(off / big.length) + "%p</b> 차이" : "표본이 아직 적어요") + '</p><div class="tm-t">' +
        bk.map(function(b){ return calRow(b.bucket, b.n, parseInt(b.bucket, 10) + 5, b.rate); }).join("") + '</div>';
    }
    var C = calib();
    [["d1", "🎲 오를 확률 — 내일"], ["d5", "🎲 오를 확률 — 일주일"]].forEach(function(x){ var c = C[x[0]]; if (!c || !c.n) return;
      var gap = c.act - c.say;
      h += '<div class="tm-h"><b>' + x[1] + '</b><span>' + c.n + '번 채점</span></div>' +
        '<p class="tm-big ' + (Math.abs(gap) > 7 ? "lose" : "") + '">「오른다 ' + Math.round(c.say) + '%」라 했는데 실제 오른 건 <b>' + Math.round(c.act) + '%</b></p><div class="tm-t">' +
        c.rows.map(function(r){ return calRow(r.t, r.n, r.say, r.act); }).join("") + '</div>'; });
    if (!h) return '<span class="tm-n">채점 자료를 못 받았어요</span>';
    return h + '<p class="tm-lg"><i class="act"></i>실제로 맞은 비율 <i class="say"></i>앱이 말한 확률</p>' +
      '<span class="tm-n">막대가 세로 금에 닿으면 말한 대로 맞은 것 · 「오를 확률」은 10/14부터 내리는 장에서만 채점돼 높게 말한 쪽으로 치우쳤어요(일주일은 날이 겹쳐 실제 표본은 약 8주) · 표본이 더 쌓일 때까지 화면 확률 숫자는 그대로 두고, 실제 비율을 옆에 같이 적어요 · 앞날 보장 아님</span>';
  }

  /* ── 화면 ── */
  var TABS = [["tm", "📼 타임머신"], ["sc", "🛡 저울"], ["cal", "🎯 성적표"]];
  function body(){
    if (!D) return '<span class="tm-n">불러오는 중…</span>';
    return TAB === "sc" ? scHtml() : TAB === "cal" ? calHtml() : tmHtml();
  }
  function view(){
    css();
    return '<div id="tmv" class="tmv no-clp tidy-x ez-no" data-noemo="1"><div class="tm-tabs" role="tablist">' + TABS.map(function(t){ return '<button type="button" role="tab" data-tmtab="' + t[0] + '" aria-selected="' + (TAB === t[0]) + '" class="' + (TAB === t[0] ? "on" : "") + '">' + t[1] + '</button>'; }).join("") + '</div>' +
      '<section class="card tm-card no-clp" data-cz="done" data-xc="1" id="tmbody">' + body() + '</section></div>';
  }
  function paint(){
    var b = document.getElementById("tmbody"); if (!b) return;
    b.innerHTML = body();
    [].forEach.call(document.querySelectorAll("#tmv [data-tmtab]"), function(x){ var on = x.dataset.tmtab === TAB; x.classList.toggle("on", on); x.setAttribute("aria-selected", on); });
  }
  function load(){
    if (D || BUSY) return Promise.resolve(D); BUSY = true;
    return Promise.all([gj(RM + "hold_prob_log.json"), gj(RM + "say_log.json"), gj("archive/x/pb_today.json"), gj(RM + "scores.json"), gj("archive/x/prob_hist.json"), gj("archive/x/market_perf.json"), gj(RM + "say.json", 120000)]).then(function(r){
      BUSY = false; D = build(r[0], r[1], r[2], r[3], r[4], r[5], r[6]); window.__tmData = D; note(); return D; }, function(){ BUSY = false; return null; });
  }
  /* 🎲 오를 확률 화면 맨 아래에 실제 비율 한 줄(숫자는 안 바꿈) */
  function note(){
    try { var el = document.getElementById("prcal"); if (!el || !D) return; var C = calib(), a = C.d1, b = C.d5; if (!a.n) return;
      el.innerHTML = '📏 지금까지 실제 — 내일 「오른다 ' + Math.round(a.say) + '%」 → 실제 ' + Math.round(a.act) + '% (' + a.n + '번)' + (b.n ? ' · 일주일 「' + Math.round(b.say) + '%」 → 실제 ' + Math.round(b.act) + '% (' + b.n + '번)' : '') + ' · <button type="button" class="tm-lk" data-go="tm" data-tmopen="cal">확률 성적표 ›</button>'; } catch(_) {}
  }
  document.addEventListener("click", function(ev){
    var t = ev.target.closest && ev.target.closest("[data-tmtab],[data-tmstep],[data-go='tm']"); if (!t) return;
    if (t.dataset.go === "tm"){ if (t.dataset.tmopen) TAB = t.dataset.tmopen; if (typeof window.go === "function"){ go("tm"); window.scrollTo(0, 0); } return; }
    if (t.dataset.tmtab){ TAB = t.dataset.tmtab; paint(); return; }
    if (t.dataset.tmstep){ SEL += +t.dataset.tmstep; paint(); }
  });
  document.addEventListener("input", function(ev){ var t = ev.target; if (!t || !t.classList || !t.classList.contains("tm-rg")) return; SEL = +t.value;
    var b = document.getElementById("tmbody"); if (!b) return; var y = window.scrollY; b.innerHTML = body(); var r = b.querySelector(".tm-rg"); if (r) r.focus({preventScroll: true}); window.scrollTo(0, y); });

  var V0 = window.hubView, I0 = window.hubInit;
  window.hubView = function(key){ if (key === "tm") return view(); return V0 ? V0(key) : ""; };
  window.hubInit = function(key){ if (key === "tm"){ load().then(paint); return; } if (I0) I0(key); if (key === "prob") load(); };
  window.__tm = {load: load, walk: walk, calib: function(){ return D ? calib() : null; }, note: function(){ load().then(note); }, tab: function(t){ TAB = t; }};

  var CSSON = false;
  function css(){
    if (CSSON) return; CSSON = true;
    var s = document.createElement("style"); s.textContent =
      ".tmv{display:grid;gap:10px}.tm-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}" +
      ".tm-tabs button{min-height:44px;padding:8px 4px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--sub);font:inherit;font-size:13.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".tm-tabs button.on{background:var(--acc);border-color:var(--acc);color:#fff}" +
      ".tm-card{padding:14px}.tm-n{display:block;margin:8px 0 0;font-size:12.5px;line-height:1.55;color:var(--sub);word-break:keep-all}" +
      ".tm-sl{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;align-items:center}.tm-sl button{height:48px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);color:var(--text);font-size:16px}.tm-sl button:disabled{opacity:.3}" +
      ".tm-sd{text-align:center;min-width:0}.tm-sd b{display:block;font-size:26px;font-weight:900;letter-spacing:-.5px;font-variant-numeric:tabular-nums}.tm-sd small{display:block;font-size:12.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".tm-rg{width:100%;margin:12px 0 2px;height:28px;accent-color:var(--acc)}.tm-ax{display:flex;justify-content:space-between;font-size:11.5px;color:var(--dim);font-variant-numeric:tabular-nums}" +
      ".tm-k{margin:10px 0 0;padding:9px 11px;border-radius:10px;background:var(--panel2);font-size:13px;line-height:1.5;word-break:keep-all}.tm-k small{display:block;font-size:11.5px;color:var(--dim)}" +
      ".tm-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:12px}.tm-sum div{padding:9px 6px;border-radius:10px;background:var(--panel2);text-align:center;min-width:0}.tm-sum small{display:block;font-size:11px;color:var(--sub);line-height:1.3;word-break:keep-all}.tm-sum b{display:block;margin-top:3px;font-size:17px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-sum .win b,.tm-big.win b,.tm-b em.win{color:#2fb37a}.tm-sum .lose b,.tm-big.lose b,.tm-b em.lose{color:#e0913a}" +
      ".tm-t{margin-top:10px;display:grid}.tm-r{display:grid;grid-template-columns:minmax(0,1fr) 62px 56px 74px;gap:5px;align-items:center;padding:9px 0;border-top:1px solid var(--line);font-size:13.5px}" +
      "#tmv .tm-r b,#tmv .tm-b b,#tmv .tm-c b{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tm-s{font-size:12.5px;color:var(--sub);white-space:nowrap}.tm-p{text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}" +
      ".tm-v{font-style:normal;font-size:12px;font-weight:700;text-align:center;padding:4px 0;border-radius:8px;background:var(--panel2);color:var(--sub);white-space:nowrap}.tm-v.ok{background:rgba(47,179,122,.16);color:#2fb37a}.tm-v.no{background:rgba(224,145,58,.16);color:#e0913a}" +
      ".tm-bal{position:relative;height:104px;margin:6px 0 0}.tm-beam{position:absolute;left:6%;right:6%;top:18px;height:4px;border-radius:2px;background:var(--sub);transform-origin:50% 50%;transition:transform .5s}" +
      ".tm-beam span{position:absolute;top:8px;width:46%;padding:8px 4px;border-radius:10px;background:var(--panel2);text-align:center}.tm-beam .l{left:0}.tm-beam .r{right:0}.tm-beam small{display:block;font-size:11.5px;color:var(--sub);white-space:nowrap}.tm-beam b{display:block;font-size:16px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-piv{position:absolute;left:50%;top:14px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--text)}" +
      ".tm-big{margin:6px 0 0;font-size:15px;line-height:1.45;text-align:center;word-break:keep-all}.tm-big b{font-size:19px;font-weight:900}" +
      ".tm-b{display:grid;grid-template-columns:76px minmax(0,1fr) minmax(0,1fr) 84px;gap:6px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:13px}.tm-bb{height:10px;border-radius:5px;background:var(--panel2);overflow:hidden}.tm-bb i{display:block;height:100%;border-radius:5px}" +
      ".tm-bb .sv,.tm-lg .sv{background:#2fb37a}.tm-bb .ms,.tm-lg .ms{background:#e0913a}.tm-b em{font-style:normal;text-align:right;font-weight:700;font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums}" +
      ".tm-lg{margin:10px 0 0;font-size:12px;color:var(--sub)}.tm-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 8px;vertical-align:-1px}.tm-lg i:first-child{margin-left:0}.tm-lg .act{background:var(--acc)}.tm-lg .say{width:3px;background:var(--text)}" +
      ".tm-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line)}.tm-h:first-child{margin-top:0;padding-top:0;border-top:0}.tm-h b{font-size:15px;font-weight:900}.tm-h span{font-size:12px;color:var(--sub);white-space:nowrap}" +
      ".tm-c{display:grid;grid-template-columns:72px minmax(0,1fr) 40px;gap:6px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:13px}.tm-c small{grid-column:2/4;font-size:11.5px;color:var(--sub);margin-top:-3px}.tm-c.thin{opacity:.55}" +
      ".tm-cb{position:relative;height:12px;border-radius:6px;background:var(--panel2)}.tm-cb .act{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:var(--acc)}.tm-cb .say{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1px;border-radius:2px;background:var(--text);z-index:1}" +
      ".tm-c em{font-style:normal;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.tm-lk{border:0;background:none;color:var(--acc);font:inherit;font-weight:700;padding:6px 0;text-decoration:underline}" +
      ":root[data-ui=light] .tm-tabs button.on{color:#fff}";
    document.head.appendChild(s);
  }
})();
;
__bk(108);
/* ======== selfcheck.js ======== */
/* CH Investing — 🩺 실기기 자가 진단 (12/11 냉정 분석 10차 C12 — 사용자 「C 12 진행」)
   지금까지 화면 확인은 전부 PC 크롬 390px 흉내였고, 깨진 화면은 사용자가 먼저 발견했음(11/30 「이게 뭐냐 쫌」 · 12/7 「지키기·코스피가 두 줄로 꺾임」).
   → 실제 휴대폰이 화면을 그린 뒤 스스로 세 가지를 잼:
     ① 옆으로 넘침 — 화면 폭 밖으로 나간 칸(옆으로 미는 줄·잘라 숨기는 칸 안은 뺌)
     ② 짧은 낱말 두 줄 꺾임 — 6자 안쪽 단추·이름표가 두 줄 이상
     ③ 글자 잘림 — 한 줄로 못 박은 칸에서 글이 … 로 잘렸는데 4자도 안 보임
   보내는 것: 화면 이름 · 칸의 class 이름 · 넘친 px 구간 · 화면 폭 구간 · 글자 크기 배율 — 그게 전부(글 내용·이름·입력값·기기 번호 없음)
   길: early.js chErr("layout") → 10분에 한 번·앱 내릴 때 → usage.py → archive/x/errors.json → 🩺 건강검진(2대 이상·5번 이상이면 문제) → 자가 업그레이드가 고침
   화면엔 아무것도 안 그림 · 화면당 하루 한 번만 · 쉬는 틈(requestIdleCallback)에만 */
(function(){
  if (!window.chErr || !document.querySelectorAll) return;
  var DONE = {}, DAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), KEY = "sc_done";
  try { var o = JSON.parse(localStorage.getItem(KEY) || "{}"); if (o.day === DAY) DONE = o.s || {}; } catch(_) {}
  function save(){ try { localStorage.setItem(KEY, JSON.stringify({day: DAY, s: DONE})); } catch(_) {} }
  function tab(){ return String((typeof window.curKey === "function" && window.curKey()) || (typeof window.cur !== "undefined" && window.cur) || (location.hash || "#home").slice(1) || "home").slice(0, 12); }
  function name(el){ var c = (typeof el.className === "string" ? el.className : "").trim().split(/\s+/).slice(0, 2).join(".");
    var p = el.parentElement, pc = p && typeof p.className === "string" ? p.className.trim().split(/\s+/)[0] : "";
    return (el.id ? "#" + el.id : c ? "." + c : el.tagName.toLowerCase()) + (pc ? "<" + pc : ""); }
  function clipped(el, root){ for (var p = el.parentElement; p && p !== root; p = p.parentElement){ var s = getComputedStyle(p); if (/hidden|auto|scroll|clip/.test(s.overflowX)) return true; } return false; }
  function wb(){ var w = document.documentElement.clientWidth; return "w" + Math.round(w / 10); }            // 390 → w39
  function fb(){ var f = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; return "f" + Math.round(f); }
  function pxb(n){ return n < 6 ? "~5" : n < 16 ? "6~15" : n < 40 ? "16~39" : "40+"; }
  function scan(){
    var root = document.getElementById("main"); if (!root) return [];
    var W = document.documentElement.clientWidth, out = [], seen = {}, els = root.getElementsByTagName("*"), n = Math.min(els.length, 2500);
    function add(kind, el, more){ var k = kind + " " + name(el); if (seen[k] || out.length >= 6) return; seen[k] = 1; out.push(kind + " · " + name(el) + (more ? " · " + more : "")); }
    for (var i = 0; i < n; i++){
      var el = els[i], r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0) continue;
      var cs = null;
      if (r.right > W + 2 || r.left < -2){ cs = getComputedStyle(el); if (cs.position !== "fixed" && cs.visibility !== "hidden" && !clipped(el, root)) add("넘침", el, pxb(Math.round(Math.max(r.right - W, -r.left))) + "px"); }
      if (el.children.length === 0 || /^(BUTTON|B|SPAN|SMALL|EM|I|LABEL|TH|TD)$/.test(el.tagName)){
        var t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (!t) continue;
        if (el.children.length === 0 && t.length >= 2 && t.length <= 6 && !/\s/.test(t)){ cs = cs || getComputedStyle(el); var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
          if (cs.display !== "inline" && r.height > lh * 1.8 && r.height < lh * 4) add("두줄", el, t.length + "자"); }
        if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0){ cs = cs || getComputedStyle(el);
          if (cs.textOverflow === "ellipsis" && cs.whiteSpace === "nowrap"){ var per = parseFloat(cs.fontSize) || 14; if (el.clientWidth < per * 4 && t.length > 4) add("잘림", el, ""); } }
      }
    }
    if (document.documentElement.scrollWidth > W + 2 && !out.some(function(x){ return x.indexOf("넘침") === 0; })) out.push("넘침 · 화면 전체 · " + pxb(document.documentElement.scrollWidth - W) + "px");
    return out;
  }
  function run(){
    var t = tab(); if (DONE[t]) return; DONE[t] = 1; save();
    var res = []; try { res = scan(); } catch(_) { return; }
    res.forEach(function(m){ window.chErr("layout", m + " · " + wb() + " " + fb(), "", ""); });
    window.__scLast = {tab: t, res: res};
  }
  var T = null;
  function plan(){ try { if (navigator.webdriver) return; } catch(_) {}   // 자동 검진 로봇은 안 보냄
    clearTimeout(T); T = setTimeout(function(){ (window.requestIdleCallback || function(f){ setTimeout(f, 200); })(run); }, 6000); }
  window.addEventListener("hashchange", plan);
  if (document.readyState === "complete") plan(); else window.addEventListener("load", plan);
  window.__selfcheck = {scan: scan, run: function(){ DONE = {}; run(); return window.__scLast; }};
})();
;
__bk(109);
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
__bk(110);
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
__bk(111);
__be(10);
