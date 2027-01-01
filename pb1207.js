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
        PB = r[0] || PB; QA = (r[1] && r[1].items) ? (window.qaKo ? window.qaKo(r[1]) : r[1]) : QA;  /* 🔧 12/25 고객 답 속 내부 이름 → 한글(mine.js qaKo) */ K = r[2] || K; U = r[3] || U; X = r[4] || X; SY = (r[5] && r[5].markets) ? r[5] : SY; T0 = Date.now();
        if (!QA) return gj("archive/mb/market/qa.json", 600000).then(function(q){ if (q && q.items) QA = window.qaKo ? window.qaKo(q) : q; });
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
  D.addEventListener("click", function(ev){ var g = ev.target && ev.target.closest && ev.target.closest("[data-p7go]"); if (!g) return; ev.preventDefault(); ev.stopPropagation();
    var d = D.querySelector('details.pb-sx[data-sx="' + g.getAttribute("data-p7go") + '"]'); if (!d) return; d.open = true; SXO[d.getAttribute("data-sx")] = 1;
    setTimeout(function(){ try { var y = d.getBoundingClientRect().top + window.scrollY - 76; window.scrollTo({top: y, behavior: "smooth"}); } catch(x) {} }, 60); }, true);
  D.addEventListener("toggle", function(ev){ var t = ev.target; if (t && t.classList && (t.classList.contains("pb-sx") || t.classList.contains("pb-bc"))){ var k = t.getAttribute("data-sx"); if (t.open) SXO[k] = 1; else delete SXO[k]; } else if (t && t.classList && t.classList.contains("p7-mo")){ var mk2 = t.getAttribute("data-sx"); if (t.open) SXO[mk2] = 1; else delete SXO[mk2]; } else if (t && t.classList && t.classList.contains("p7-fp")){ var ps = t.closest && t.closest(".pb-sx"), pk = ps && "fp:" + ps.getAttribute("data-sx"); if (pk){ if (t.open) SXO[pk] = 1; else delete SXO[pk]; } } }, true);   /* 🎨 1/1 「🔍 정확한 조건 보기」 연 것도 다시 그릴 때 유지 */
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
  /* 🎨 1/1 사용자 「이런 설명들을 직관적이고 좀 쉽게 · 보는 사람이 우와~~ 할 정도로 다 바꿔보자」 — 펼친 칸을 글줄·칩 대신 그림으로(숫자는 전부 그대로 · 새 계산 없음)
     ① 한마디 판정(🟢 믿을 만 · 🟡 비슷 · ⚪ 표본 적음 · 🔵 오히려 낮음) ② 💡 이게 뭔지 쉬운 말 한 문장 ③ 맞대결 막대(이 방법 vs 아무 날) ④ 점 그림(28번 중 21번)
     ⑤ 💰 100만원을 넣었다면 ⑥ 지금 켜졌나 ⑦ 정확한 조건·검증 숫자는 맨 아래 「🔍 정확한 조건 보기」 안으로 — 끄려면 이 블록을 12/31 판으로 되돌리기 */
  function p7n(v){ var a = Math.abs(+v || 0), s = a >= 1000 ? a.toFixed(0) : a.toFixed(1); return s.replace(/\.0$/, ""); }
  function p7won(p){ return p7n(100 + (+p || 0)) + "만원"; }                                   // 100만원 → 107.5만원
  function p7dif(p){ return (p > 0 ? "+" : p < 0 ? "−" : "") + p7n(p) + "만원"; }              // +2만원 · −2.8만원
  function p7vd(k, big, small){ return '<p class="p7-vd ' + k + '"><i aria-hidden="true">' + ({ok: "🟢", so: "🟡", few: "⚪", bad: "🔵"}[k] || "🟡") + '</i><span><b>' + big + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</span></p>'; }
  function p7vs(k, t, t2){ return ({ok: "🟢 ", so: "🟡 ", few: "⚪ ", bad: "🔵 "}[k] || "") + t + (t2 ? '</span><span class="sm dv">' + t2 : ""); }   // 접힌 줄에 붙는 짧은 판정
  function p7wh(t){ return '<p class="p7-w"><i aria-hidden="true">💡</i><span>' + t + '</span></p>'; }
  function p7tt(t){ return '<p class="p7-t">' + t + '</p>'; }
  /* 막대: rows = [{l, v, me(강조), now(지금), dn(파랑), s(작은 덧말)}] · lg = 이름이 길어 이름을 막대 위에 */
  function p7bar(rows, tag, tk, lg){ rows = (rows || []).filter(function(r){ return r && r.v != null && !isNaN(r.v); }); if (!rows.length) return "";
    return '<div class="p7-du' + (lg === "md" ? " md" : lg ? " lg" : "") + '">' + rows.map(function(r){ var w = Math.max(3, Math.min(100, +r.v));
      return '<p class="' + (r.me ? "me " : "") + (r.now ? "now " : "") + (r.dn ? "dn" : "") + '"><span>' + (r.now ? '<em>지금</em>' : '') + r.l + (r.s ? '<small>' + r.s + '</small>' : '') + '</span><i><u style="width:' + w + '%"></u></i><b>' + r.v + '%</b></p>'; }).join("") +
      (tag ? '<em class="tg ' + (tk || "") + '">' + tag + '</em>' : '') + '</div>'; }
  function p7gap(v, b, nm){ var d = Math.round(v - b); nm = nm || "아무 날";
    return d >= 10 ? [nm + "보다 " + d + "%p 높아요 👍", "g"] : d >= 3 ? [nm + "보다 " + d + "%p 높아요 — 차이가 작아요", ""] : d > -3 ? [nm + "과 거의 같아요", ""] : [nm + "보다 " + (-d) + "%p 낮아요", "b"]; }
  /* 점 그림: 30번 이하면 실제 횟수 그대로 · 많으면 10번꼴로 */
  function p7dot(n, pct, verb, unit){ n = +n || 0; if (!n) return ""; var real = n <= 30, tot = real ? n : 10, up = Math.round(tot * pct / 100), h = "";
    for (var i = 0; i < tot; i++) h += '<i class="' + (i < up ? "" : "x") + '"></i>';
    return '<div class="p7-dt' + (tot > 14 ? " sm" : "") + '"><p class="d" aria-hidden="true">' + h + '</p><p class="c">' + (real ? '<b>' + n + '번 중 ' + up + '번</b> ' + verb : '<b>10번에 ' + up + '번꼴</b>로 ' + verb + ' <small>(' + n.toLocaleString() + (unit || "번") + ' 봄)</small>') + '</p></div>'; }
  /* 숫자 상자 3칸까지: [{l, v, c(up|dn), s}] */
  function p7box(title, L){ L = (L || []).filter(function(x){ return x && x.v != null; }); if (!L.length) return "";
    return (title ? p7tt(title) : "") + '<p class="p7-wn n' + L.length + '">' + L.map(function(x){ return '<span class="' + (x.c || "") + '"><small>' + x.l + '</small><b>' + x.v + '</b>' + (x.s ? '<small class="s">' + x.s + '</small>' : '') + '</span>'; }).join("") + '</p>'; }
  function p7nw(ic, t){ return t ? '<p class="p7-nw"><i aria-hidden="true">' + ic + '</i><span>' + t + '</span></p>' : ""; }
  function p7fp(h){ return h ? '<details class="p7-fp"><summary>🔍 정확한 조건·검증 숫자 보기 <i aria-hidden="true">▾</i></summary><div>' + h + '</div></details>' : ""; }
  /* 🧺 1/1 사용자 「여기서 강한 종목 묶음을 알려줘야지」 — 오늘 이 묶음에 드는 종목(p70_state.json k2 · 매일 · 확률 계산과 같은 식) · where = 칸마다 다른 열림 기억 열쇠 */
  function p7k2(k, where){ try { var S = P7S && P7S.mk && P7S.mk[k], K = S && S.k2; if (!K || !K.l) return "";
      var us = k === "us", lk = 0, m = /^\d{4}-(\d\d)-(\d\d)/.exec(K.d || S.asof || ""), day = m ? (+m[1]) + "/" + (+m[2]) : "",
          dupN = {}, EX = {HK: "홍콩", SS: "상해", SZ: "심천"}, _d = K.l.forEach(function(x){ if (x[1]) dupN[x[1]] = (dupN[x[1]] || 0) + 1; }),
          chip = function(x){ var code = String(x[0]), nm = x[1] || code.replace(/\.(KS|KQ|SS|SZ|HK|T)$/, ""), lock = /^(688\d{3}\.SS|30[01]\d{3}\.SZ)$/.test(code); if (lock) lk++;
            return '<span>' + (lock ? "🔒 " : "") + '<b>' + e(nm) + '</b>' + (us && x[1] ? '<i>' + e(code) + '</i>' : dupN[x[1]] > 1 && EX[code.split(".").pop()] ? '<i>' + EX[code.split(".").pop()] + '</i>' : '') + (x[2] != null ? '<em class="' + cl(x[2]) + '">' + sg(x[2], 0) + '</em>' : '') + '</span>'; },
          head = K.l.slice(0, 12).map(chip).join(""), rest = K.l.slice(12), key = "k2:" + where + k,
          more = rest.length ? '<details class="p7-mo" data-sx="' + key + '"' + (SXO[key] ? " open" : "") + '><summary>＋' + (K.n - 12) + '개 더 보기 <i aria-hidden="true">▾</i></summary><p class="p7-k2">' + rest.map(chip).join("") + (K.n > K.l.length ? '<span>… 그 밖에 ' + (K.n - K.l.length) + '개</span>' : '') + '</p></details>' : "";
      return '<div class="p7-kb"><p class="p7-t">📋 오늘 이 묶음에 드는 종목 <b>' + K.n + '개</b> <small>살펴본 ' + K.of + '개 중' + (day ? " · " + day + " 종가" : "") + '</small></p>' +
        (K.n ? '<p class="p7-k2">' + head + '</p>' + more + '<p class="p7-ks">오른쪽 숫자 = 최근 석 달 등락 · 많이 오른 순 · 조건: 오르는 흐름(주가 &gt; 50일 평균 &gt; 200일 평균) + 1년 최고가에서 10% 안' + (lk ? ' · 🔒 = 과창판·창업판(한국 개인은 직접 못 사요)' : '') + ' · 확률은 한두 개가 아니라 <b>전부 조금씩</b> 담았을 때 숫자예요 · 매수 추천 아님</p>'
             : '<p class="p7-ks">지금은 조건(오르는 흐름 + 1년 최고가 근처)에 맞는 종목이 없어요. 시장이 살아나면 여기에 채워져요.</p>') + '</div>'; } catch(z) { return ""; } }
  function p7wrap(a){ return '<div class="pb-fr p7">' + a.filter(Boolean).join("") + '</div>'; }
  var P7W = {m2: ["☀️", "맑음 — 지수가 평균선 둘 다 위", "평균선 둘 다 위"], m1: ["🌤", "갬 — 긴 평균선(200일) 위", "긴 평균선 위"], m4: ["🌥", "흐림 — 긴 평균선 아래 · 짧은 선 위", "긴 평균선 아래"], m5: ["🌧", "비 — 지수가 평균선 둘 다 아래", "평균선 둘 다 아래"]};
  var P7C = {kr: ["kr"], us: ["us"], cn: ["cn", "hk", "cnt"], jp: ["jp"]};
  function p70Html(c, sx, ln, grpH){ try { var mk = P70 && P70.mk, ks = (P7C[c] || []).filter(function(k){ return mk && mk[k]; }); if (!ks.length) return "";
      var md = function(d){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ""); return m ? (m[1] === String(P70.at).slice(0, 4) ? "" : m[1].slice(2) + "/") + (+m[2]) + "/" + (+m[3]) : ""; },
          ym = function(d){ var m = /^(\d{4})-(\d\d)/.exec(d || ""); return m ? m[1].slice(2) + "년 " + (+m[2]) + "월" : ""; },
          at = md(P70.at), many = ks.length > 1, rows = [];
      ks.forEach(function(k){ var o = mk[k], t = o.thrust, d = o.dip, b = o.bask, pre = "", mny = false, rk = [], sm = [], ov = [], ix = e(o.ix);   // 시장이 여럿인 탭(중·홍)은 시장마다 한 줄로 접어 둠
        if (t && t.n6){ var df = t.up6 - t.b6, tu = Math.round(t.n6 * t.up6 / 100),
              v = t.ok ? "✅ 미리 정한 기준 통과" : df < 0 ? "아무 날보다 오히려 낮았어요" : df < 10 ? "아무 날 산 것과 차이가 작아요" : t.up12 - t.b12 < 10 ? "6개월은 높지만 12개월은 아무 날과 차이가 작아요 — 기준 미달" : "기준 미달",
              tk = t.ok ? "ok" : df < 0 ? "bad" : "so",
              tv = t.ok ? ["믿을 만한 신호예요", "미리 정한 기준을 통과했어요" + (t.n6 < 15 ? " · 다만 " + t.n6 + "번뿐이라 조심" : "")]
                 : df < 0 ? ["이 시장에선 안 통했어요", "아무 날 산 것보다 오히려 덜 올랐어요"]
                 : df < 10 ? ["특별한 신호는 아니에요", "이 신호가 없던 아무 날에 사도 비슷하게 올랐어요"]
                 : t.up12 - t.b12 < 10 ? ["아직 믿기엔 일러요", "6개월은 좋았지만 1년 뒤는 아무 날과 비슷했어요"] : ["아직 믿기엔 일러요", "높긴 한데 미리 정한 기준에는 못 미쳤어요"],
              tg = p7gap(t.up6, t.b6);
          sm.push("🚀 " + t.up6 + "%"); ov.push(["p7t" + k, "🚀", "시장이 확 살아난 뒤", t.up6 + "%", tk]); rk.push(sx("p7t" + k, ln("🚀 " + pre + (mny ? "시장 급반전 뒤 6개월" : "시장이 확 살아난 뒤 6개월"), "", p7vs(tk, t.n6 + "번 중 " + tu + "번 오름", "아무 날 " + t.b6 + "%"), t.up6 + "%", t.ok ? "up" : ""),
            p7wrap([p7vd(tk, tv[0], tv[1]),
              p7wh('내리는 종목이 더 많던 시장이 <b>2주 안에 갑자기</b> 오르는 종목 천지로 바뀐 날이에요. 그다음 날 ' + ix + '를 샀다고 치고 6개월 뒤를 봤어요.'),
              p7tt("⚔️ 6개월 뒤 올라 있던 비율"), p7bar([{l: "이 신호 뒤", v: t.up6, me: 1}, {l: "아무 날", v: t.b6}], tg[0], tg[1]),
              p7dot(t.n6, t.up6, "올랐어요"),
              p7box("💰 그날 100만원을 넣었다면", [{l: "6개월 뒤 보통", v: p7won(t.avg6), c: cl(t.avg6)}, {l: "가장 나빴을 때", v: p7won(t.worst6), c: cl(t.worst6)}, {l: "1년 뒤 보통", v: p7won(t.avg12), c: cl(t.avg12), s: t.up12 + "% 오름"}]),
              p7nw("📅", (t.last ? "마지막 신호는 <b>" + md(t.last) + "</b>" : "") + (t.pend || []).map(function(x){ return ' · ' + md(x.d) + ' 신호는 아직 채점 전' + (x.r != null ? '(' + at + '까지 <b class="' + cl(x.r) + '">' + sg(x.r) + '</b>)' : ''); }).join("")),
              p7fp('<p>오르는 종목 비율(10일 평균)이 40% 아래에서 10거래일 안에 61.5% 위로 뛴 다음 날 지수(' + ix + ')를 샀다면 · ' + e(t.first) + '년~ · 신호 ' + t.n6 + '번</p>' +
                '<p class="pb-fc"><span>6개월 뒤 오름 ' + t.up6 + '% · 평균 ' + sg(t.avg6) + '</span><span class="dn">가장 나빴던 때 ' + sg(t.worst6) + '</span><span>12개월 뒤 ' + t.up12 + '% · ' + sg(t.avg12) + '</span><span>아무 날 ' + t.b6 + '% · ' + t.b12 + '%</span></p><p>' + v + (t.n6 < 15 ? ' · 표본이 ' + t.n6 + '번뿐' : '') + '</p>')]))); }
        var cp = o.cop; if (cp && cp.n6){ /* 🌀 12/24 사용자 「그리고 코폭곡선 넣어보자」 — 코폭 곡선(월 · 14개월+11개월 등락의 10개월 가중평균)이 0 아래에서 위로 꺾인 달 말 → 지수 6개월 · 서버 실험 k1224_mkt2 · 지금 값은 p70_state.json(매일) */
          var cd = cp.up6 - cp.b6, cs = (P7S && P7S.mk && P7S.mk[k] && P7S.mk[k].cop) || null, cu = Math.round(cp.n6 * cp.up6 / 100),
              cv = cp.ok ? "✅ 미리 정한 기준 통과" : cp.n6 < 8 ? "표본 부족(" + cp.n6 + "번) — 판단 못 함" : cd < 0 ? "아무 날보다 오히려 낮았어요" : cd < 10 ? "아무 날 산 것과 차이가 작아요" : (cp.an < 3 || cp.bn < 3) ? "높지만 한쪽 구간 신호가 3번이 안 돼요(~2015 " + cp.an + "번 · 2016~ " + cp.bn + "번) — 기준 미달" : "기준 미달(앞·뒤 구간)",
              ck = cp.ok ? "ok" : cp.n6 < 8 ? "few" : cd < 0 ? "bad" : "so",
              cw = cp.ok ? ["믿을 만한 신호예요", "미리 정한 기준을 통과했어요"]
                 : cp.n6 < 8 ? ["아직 판단할 수 없어요", "신호가 " + cp.n6 + "번뿐이라 " + (cp.up6 >= 100 ? "100%여도 " : "") + "우연일 수 있어요"]
                 : cd < 0 ? ["이 시장에선 안 통했어요", "아무 날 산 것보다 오히려 덜 올랐어요"]
                 : cd < 10 ? ["특별한 신호는 아니에요", "아무 날에 사도 비슷하게 올랐어요"]
                 : ["아직 믿기엔 일러요", (cp.an < 3 || cp.bn < 3) ? "높지만 신호가 한쪽 시기에 몰려 있어요(2015년까지 " + cp.an + "번 · 그 뒤 " + cp.bn + "번)" : "높긴 한데 앞·뒤 시기 기준에는 못 미쳤어요"],
              cg = p7gap(cp.up6, cp.b6),
              cn = !cs ? "" : cs.sig6 ? ["🔔", "<b>최근 6개월 안에 신호가 나왔어요</b>(" + md(cs.last) + ")"] : cs.soon ? ["⏳", "<b>이번 달이 이대로 끝나면 신호</b>가 나와요"]
                 : cs.pv < 0 ? ["🌧", "<b>아직 신호 전이에요</b> — 곡선이 0 아래(" + sg(cs.pv).replace("%", "") + ")" + (cs.cv != null && cs.cv > cs.pv ? "에서 올라오는 중" : "에서 아직 내려가는 중")]
                 : ["💤", "<b>지금은 신호가 나올 자리가 아니에요</b> — 지수가 이미 올라 있는 상태(곡선 " + sg(cs.pv).replace("%", "") + " · 0 아래로 내려갔다 올라와야 신호)"];
          sm.push("🌀 " + cp.up6 + "%"); ov.push(["p7c" + k, "🌀", "긴 하락 끝 신호(코폭)", cp.up6 + "%", ck]); rk.push(sx("p7c" + k, ln("🌀 " + pre + (mny ? "코폭 신호 뒤 6개월" : "코폭 곡선 신호 뒤 6개월"), "", p7vs(ck, cp.n6 + "번 중 " + cu + "번 오름", "아무 날 " + cp.b6 + "%"), cp.up6 + "%", cp.ok ? "up" : ""),
            p7wrap([p7vd(ck, cw[0], cw[1]),
              p7wh('1년 넘게 힘이 빠지던 ' + ix + '가 <b>다시 위로 돌아선 달</b>이에요. 큰 하락이 끝났는지 보는, 한 달에 한 번만 확인하는 느린 신호예요(코폭 곡선).'),
              p7tt("⚔️ 6개월 뒤 올라 있던 비율"), p7bar([{l: "이 신호 뒤", v: cp.up6, me: 1}, {l: "아무 날", v: cp.b6}], cp.n6 < 8 ? "신호가 " + cp.n6 + "번뿐 — 견주기엔 너무 적어요" : cg[0], cp.n6 < 8 ? "" : cg[1]),
              (cp.sig && cp.sig.length ? p7tt("📜 신호가 나왔던 " + cp.sig.length + "번 — 6개월 뒤 지수") + '<p class="p7-hs">' + cp.sig.map(function(x){ return '<span class="' + cl(x[1]) + '"><small>' + ym(x[0]) + '</small><b>' + sg(x[1]) + '</b></span>'; }).join("") + '</p>' : p7dot(cp.n6, cp.up6, "올랐어요")),
              p7box("💰 그날 100만원을 넣었다면", [{l: "6개월 뒤 보통", v: p7won(cp.avg6), c: cl(cp.avg6)}, {l: "가장 나빴을 때", v: p7won(cp.worst6), c: cl(cp.worst6)}, {l: "1년 뒤 보통", v: p7won(cp.avg12), c: cl(cp.avg12), s: cp.up12 + "% 오름"}]),
              cn ? p7nw(cn[0], cn[1] + (cs.cv != null && !cs.sig6 && !cs.soon ? " · 이번 달 잠정 " + sg(cs.cv).replace("%", "") : "")) : "",
              p7fp('<p>지수(' + ix + ')의 14개월·11개월 등락을 더해 10개월 가중평균한 값이 0 아래에서 위로 꺾인 달 말 다음 날 샀다면 · ' + e(cp.first) + '년~ · 긴 하락 뒤 돌아서는지 보는 월 단위 신호</p>' +
                '<p class="pb-fc"><span>6개월 뒤 오름 ' + cp.up6 + '% · 평균 ' + sg(cp.avg6) + '</span><span class="dn">가장 나빴던 때 ' + sg(cp.worst6) + '</span><span>12개월 뒤 ' + cp.up12 + '% · ' + sg(cp.avg12) + '</span><span>아무 날 ' + cp.b6 + '% · ' + cp.b12 + '%</span></p>' +
                '<p>' + cv + (cp.last ? ' · 마지막 신호 ' + md(cp.last) : '') + '</p>')]))); }
        if (d && d.n){ var dg = p7gap(d.win, d.bw, "같은 종목을 아무 날 산 것"), dk = d.ok ? "ok" : "so";
          sm.push("🪂 " + d.win + "%"); ov.push(["p7d" + k, "🪂", "급락 뒤 반등", d.win + "%", dk]); rk.push(sx("p7d" + k, ln("🪂 " + pre + (mny ? "강한 종목 급락 반등" : "강한 종목 급락 뒤 반등"), "", p7vs(dk, "10번에 " + Math.round(d.win / 10) + "번꼴 이김", "한 번 " + sg(d.avg, 2)), d.win + "%", d.ok ? "up" : ""),
            p7wrap([d.ok ? p7vd("ok", "믿을 만한 방법이에요", "미리 정한 기준을 통과했어요") : p7vd("so", "자주 이기지만, 질 때 더 크게 잃어요", "이길 땐 " + sg(d.aw) + " · 질 땐 " + sg(d.al) + " — 70% 기준에는 못 미쳤어요"),
              p7wh('잘 나가던 강한 종목이 <b>2~3일 갑자기 뚝</b> 떨어진 다음 날 아침에 사서, <b>살짝 반등하면 바로 판</b> 경우예요(보통 ' + d.days + '일 들고 있음).'),
              p7tt("⚔️ 이익으로 끝난 비율"), p7bar([{l: "급락 다음 날 사기", v: d.win, me: 1}, {l: "아무 날 사기", v: d.bw}], dg[0], dg[1]),
              p7dot(d.n, d.win, "이겼어요"),
              p7box("💰 100만원으로 한 번 했을 때", [{l: "이길 때 보통", v: p7dif(d.aw), c: "up"}, {l: "질 때 보통", v: p7dif(d.al), c: "dn"}, {l: "가장 나빴던 한 번", v: p7dif(d.worst), c: "dn"}]),
              p7nw("⚖️", "전부 합치면 한 번에 <b>" + p7dif(d.avg) + "</b>쯤(" + sg(d.avg, 2) + ") — 자주 조금 벌고 가끔 크게 잃는 방법이에요"),
              p7fp('<p>정배열 · 1년 고점 15% 안 · 석 달 지수보다 센 종목이 2~3일 급락(RSI(2) 5 아래)한 다음 날 시가에 사서, 종가가 5일 평균 위로 올라온 날 팔았다면(길어도 10일 · 비용 0.3%) · ' + d.n.toLocaleString() + '번</p>' +
                '<p class="pb-fc"><span>이김 ' + d.win + '%</span><span>~2015 ' + d.wa + '% · 2016~ ' + d.wb + '%</span><span class="up">벌 때 ' + sg(d.aw) + '</span><span class="dn">잃을 때 ' + sg(d.al) + '</span><span class="dn">가장 나빴던 거래 ' + sg(d.worst) + '</span><span>평균 ' + d.days + '일</span></p>' +
                '<p>' + (d.ok ? '✅ 미리 정한 기준 통과' : '70% 기준 미달(앞·뒤 구간 둘 다 70%↑ 여야 함)') + ' · 같은 종목을 아무 날 사면 ' + d.bw + '% · ' + sg(d.ba, 2) + ' · 5일 뒤에 팔면 ' + d.h5w + '% · ' + sg(d.h5a, 2) + ' — 이긴 비율의 일부는 「반등하면 바로 파는 법」이 만든 숫자예요(뜻 없는 무작위 시세로도 60%)</p>')]))); }
        var G = o.grp; if (G && G.st){ /* 🧺 12/24 「ㅇㅇ 넣어」 — 묶음으로 6개월 들었을 때 오를 확률 + 지금 어느 조건인지(archive/x/p70_state.json 매일 · 없으면 p70.json 기준일 값) · 서버 실험 k1224_chain */
          var S7 = (P7S && P7S.mk && P7S.mk[k]) || null, cur = (S7 && S7.cur) || G.cur, z6 = S7 && S7.z6 != null ? S7.z6 : G.z6, zl = (S7 && S7.zlast) || (z6 ? G.zlast : null), sAs = md((S7 && S7.asof) || G.asof),
              MNM = {m2: "200일선·50일선 위", m1: "200일선 위", m4: "200일선 아래·50일선 위", m5: "200일선·50일선 아래"}, c2 = G.st[cur] && G.st[cur].k2, b0 = G.st.m0 && G.st.m0.k0, top = G.st.m2 && G.st.m2.k2, z0 = G.st.m3 && G.st.m3.k0;
          if (c2 && b0){ var okc = c2.a >= 70 && c2.b >= 70 && c2.nd >= 120, few = function(x){ return x && x.nd < 120 ? " · 표본 적음" : ""; }, W = P7W[cur] || ["", MNM[cur], MNM[cur]], gk = okc ? "ok" : "so";
            sm.push("🧺 " + c2.d + "%"); ov.push(["p7g" + k, "🧺", "강한 종목 묶음", c2.d + "%", gk]); rk.push(sx("p7g" + k, ln("🧺 " + pre + (mny ? "묶음 6개월" : "강한 종목 묶음 6개월"), "", p7vs(gk, "지금 " + W[0] + " " + W[2], "종목 하나 " + G.one + "%"), c2.d + "%", okc ? "up" : ""),
              p7wrap([okc ? p7vd("ok", "지금 조건에서도 믿을 만해요", "어느 시기로 나눠 봐도 10번 중 7번 넘게 올랐어요")
                  : top && top.d - c2.d >= 5 ? p7vd("so", "지금은 확률이 낮은 날씨예요", "지수가 평균선 위로 올라오면(☀️) " + top.d + "%까지 올라가요")
                  : p7vd("so", "나쁘진 않지만 기준에는 못 미쳐요", "앞·뒤 시기 둘 다 70%를 넘지는 못했어요"),
                p7wh('신고가 근처의 강한 종목을 <b>한 종목이 아니라 전부 조금씩</b> 사서 6개월 들었을 때 이익이었던 비율이에요. ' + ix + ' 지수의 「날씨」에 따라 달라져요.'),
                p7tt("🌦 지수 날씨별 — 6개월 뒤 이익이었던 비율"),
                p7bar(["m2", "m1", "m4", "m5"].map(function(m){ var x = G.st[m] && G.st[m].k2, w = P7W[m]; return x ? {l: w[0] + " " + w[1], s: few(x).replace(" · ", ""), v: x.d, now: m === cur, me: m === cur} : null; }), "", "", 1),
                p7k2(k, "g"),
                p7tt("🪜 한 종목보다 묶음이 훨씬 유리했어요"),
                p7bar([{l: "종목 하나만", v: G.one}, {l: "아무 종목 묶음", v: b0.d}, {l: "강한 종목 묶음", s: "지금 날씨", v: c2.d, me: 1}], "한 종목 → 묶음으로만 바꿔도 " + G.one + "% → " + b0.d + "%", "g"),
                z6 && z0 ? p7nw("🚀", "시장이 확 살아난 신호가 <b>최근 6개월 안(" + md(zl) + ")</b>에 있었어요 — 그런 때는 아무 종목 묶음도 " + z0.d + "%") : "",
                p7fp('<p>정배열 · 1년 고점 10% 안 종목을 그날 전부 같은 비중으로 사서 6개월(126거래일) 들었을 때, 묶음 평균이 산 값보다 오른 날의 비율 · 지수(' + ix + ')가 어디 있느냐에 따라</p>' +
                  '<p>' + MNM[cur] + '일 때 ~2015 ' + c2.a + '% · 2016~ ' + c2.b + '% · ' + c2.nd + '일 · 기준일 ' + sAs + (okc ? ' · ✅ 앞·뒤 둘 다 70%↑' : ' · 앞·뒤 둘 다 70%↑ 는 아님') + '</p>' +
                  '<p>종목 하나는 시장·업종·종목 조건을 다 얹어도 몇 %p밖에 안 올랐어요.' + (z6 && z0 ? ' · 🚀 폭 급반전 최근 6개월 안일 때 아무 종목 묶음 ' + z0.d + '%(~2015 ' + z0.a + '% · 2016~ ' + z0.b + '%)' : '') + '</p>' +
                  (function(){ var HD = G.hold, R = HD && HD.r; if (!R || !R.none) return ''; /* 🛡 12/26 2회차 — 묶음에 파는 규칙 5가지(서버 실험 k1226_hold) · 6개 시장 모두 채택 없음 */
                    var one = function(r, nm){ var x = R[r]; return x ? '<span>' + nm + ' ' + x.up + '% · ' + sg(x.avg) + ' · 최악 ' + sg(x.worst, 0) + '</span>' : ''; };
                    return '<p>🛡 중간에 파는 규칙을 붙이면(' + md(HD.at) + ' 검증 · 장 상태 구분 없이 · 오른 비율 · 평균 · 가장 나빴던 때)</p><p class="pb-fc">' + one("none", "끝까지 들기") + one("stop15", "−15% 손절") + one("trail20", "고점 −20%") + one("ma50", "50일선 이탈") + one("idx200", "지수 200일선 이탈") + '</p>' +
                      '<p>' + ((HD.pass || []).length ? '✅ 미리 정한 기준을 넘은 규칙이 있어요' : '파는 규칙은 다섯 가지 모두 오를 확률과 평균을 낮췄어요. 줄어든 건 「가장 나빴던 한 번」뿐이라, 확률만 보면 끝까지 드는 쪽이에요') + '</p>'; })())]))); } }
        if (b && b.n){ var bk = b.ok ? "ok" : "so"; ov.push(["p7b" + k, "🎒", "추세 종목 5개", b.win + "%", bk]);
          rk.push(sx("p7b" + k, ln("🎒 " + pre + "추세 종목 5개 60일(지수 대비)", "", p7vs(bk, b.ok ? "묶음 담기 채택" : "지수와 비슷", "지수 대비 " + sg(b.ex) + "p"), b.win + "%", b.ok ? "up" : ""),
            p7wrap([b.ok ? p7vd("ok", "5개 묶음으로 담는 건 믿을 만해요", "지수보다 더 번 때가 절반을 넘었고 기준도 통과했어요") : p7vd("so", "지수를 이긴다고 하긴 어려워요", "동전 던지기(50%)와 큰 차이가 없었어요 — 참고만"),
              p7wh('센 업종에서 강한 종목 <b>5개를 묶어</b> 석 달(60거래일) 들었을 때, <b>' + ix + ' 지수보다 더 번</b> 비율이에요(지수가 200일선 아래인 장에서).'),
              p7tt("⚔️ 지수를 이긴 비율 — 50%가 본전"), p7bar([{l: "5개 묶음", v: b.win, me: 1}, {l: "종목 하나씩", v: b.one}, {l: "동전 던지기", v: 50}], "", ""),
              p7dot(b.n, b.win, "지수를 이겼어요"),
              p7box("📏 지수보다 얼마나 더", [{l: "묶음 보통", v: sg(b.ex) + "p", c: cl(b.ex)}, {l: "나쁜 10번 중 1번", v: sg(b.bad10) + "p", c: cl(b.bad10)}, {l: "종목 하나씩", v: sg(b.one_ex) + "p", c: cl(b.one_ex)}]),
              p7fp('<p>추세 업종의 정배열·고점 근처 종목 5개(업종당 2개까지)를 같은 비중으로 60거래일 들었을 때 지수를 이긴 비율 · 지수 200일선 아래 장 · ' + b.n + '번</p>' +
                '<p>' + (b.ok ? '✅ 묶음으로 담기 채택' : '채택 없음 — 참고만') + ' · 종목 하나를 골라 지수를 이길 확률은 어떤 조건으로도 50% 안팎이었어요</p>')]))); }
        var SE = o.sec; if (SE && SE.abs && SE.abs.n){ /* 🏭 12/26 사용자 「시장, 업종, 종목 성공 확률 높이기」 — 센 업종 3곳을 통째로 6개월 · 서버 실험 k1226_sec(5개 시장 × 24가지 방법) · 지금 장 상태는 p70_state.json */
          var S8 = (P7S && P7S.mk && P7S.mk[k]) || null, sc = (S8 && S8.cur) || (o.grp && o.grp.cur) || "", MN8 = {m2: "200일선·50일선 위", m1: "200일선 위", m4: "200일선 아래·50일선 위", m5: "200일선·50일선 아래"},
              by = SE.by && SE.by[sc], hv = by && by.n >= 60 ? by.up : SE.abs.up, dA = SE.abs.up - SE.base.up, dB = SE.base.up - SE.bot.up,
              WK = SE.weak, sv = SE.robust ? "✅ 「센 업종이 평균 업종을 이긴다」는 통과(재는 기간 4가지 중 " + SE.top_pass + "가지) — 다만 오를 확률 자체는 아무 업종과 " + sg(dA, 0) + "p 차이라 70% 기준은 미달"
                 : SE.top_pass > 0 ? "「센 업종이 평균 업종을 이긴다」는 재는 기간 4가지 중 " + SE.top_pass + "가지만 통과(이긴 날 " + SE.xs.up + "%) — 튼튼 기준(3가지) 미달 · 참고만 · 오를 확률은 아무 업종과 " + sg(dA, 0) + "p"
                 : SE.xs.up >= 55 ? "센 업종이 평균 업종을 조금 더 자주 이겼지만(" + SE.xs.up + "%) 앞·뒤 구간·우연 검사 기준에는 미달 · 오를 확률은 아무 업종과 " + sg(dA, 0) + "p"
                 : "센 업종을 골라도 평균 업종을 이긴 날이 " + SE.xs.up + "% — 고르기 효과 없음 · 오를 확률도 아무 업종과 " + sg(dA, 0) + "p",
              wv = !WK ? "" : WK.robust ? " · ✅ 가장 약한 3곳 피하기는 통과(평균 업종을 이긴 날 " + WK.xs + "%)"
                 : WK.xs <= 44 && WK.a <= 46 && WK.b <= 46 ? " · 가장 약한 3곳은 평균 업종을 이긴 날이 " + WK.xs + "%(~2015 " + WK.a + "% · 2016~ " + WK.b + "%)로 꾸준히 못했지만 우연 검사(p " + WK.p + ")는 미달 — 그 3곳을 빼도 나머지가 오를 확률은 " + WK.rest + "%(전부 " + WK.all + "%)로 거의 같아요"
                 : " · 가장 약한 3곳을 피하는 것도 효과가 뚜렷하지 않았어요(평균 업종을 이긴 날 " + WK.xs + "%)",
              sk8 = SE.robust ? "ok" : dA < -3 ? "bad" : "so", sg8 = p7gap(SE.abs.up, SE.base.up, "아무 업종");
          sm.push("🏭 " + hv + "%"); ov.push(["p7s" + k, "🏭", "센 업종 3곳", hv + "%", sk8]); rk.push(sx("p7s" + k, ln("🏭 " + pre + "센 업종 3곳 6개월", "", p7vs(sk8, SE.robust ? "평균 업종 이김" : dA < -3 ? "아무 업종보다 낮음" : "아무 업종과 비슷", "아무 업종 " + (by && by.n >= 60 ? by.base : SE.base.up) + "%"), hv + "%", ""),
            p7wrap([SE.robust ? p7vd("ok", "센 업종이 평균보다 더 벌었어요", "다만 「오를 확률」 자체는 아무 업종과 비슷해요(" + sg(dA, 0) + "p)")
                : dA < -3 ? p7vd("bad", "센 업종을 골라도 확률은 안 올라요", "아무 업종을 산 것보다 오른 비율이 오히려 낮았어요(" + sg(dA, 0) + "p)")
                : p7vd("so", "센 업종을 골라도 별 차이 없어요", "아무 업종을 산 것과 오른 비율이 비슷했어요(" + sg(dA, 0) + "p)"),
              p7wh('최근 석 달~1년 동안 <b>가장 많이 오른 업종 3곳</b>을 통째로 사서 6개월 들었을 때 이익이었던 비율이에요.'),
              p7tt("⚔️ 6개월 뒤 이익이었던 비율"), p7bar([{l: "센 업종 3곳", v: SE.abs.up, me: 1}, {l: "아무 업종", v: SE.base.up}, {l: "약한 업종 3곳", v: SE.bot.up, dn: 1}], sg8[0], sg8[1]),
              SE.by ? p7tt("🌦 지수 날씨별 — 센 업종 3곳") + p7bar(["m2", "m1", "m4", "m5"].map(function(m){ var x = SE.by[m], w = P7W[m]; return x && x.n ? {l: w[0] + " " + w[1], s: x.n < 120 ? "표본 적음" : "", v: x.up, now: m === sc, me: m === sc} : null; }), "", "", 1) : "",
              p7box("💰 100만원을 넣었다면 6개월 뒤", [{l: "보통", v: p7won(SE.abs.avg), c: cl(SE.abs.avg)}, {l: "나쁜 10번 중 1번", v: p7won(SE.abs.bad10), c: cl(SE.abs.bad10)}, {l: "평균 업종을 이긴 날", v: SE.xs.up + "%", s: sg(SE.xs.avg) + "p 더"}]),
              p7fp('<p>석 달·여섯 달·1년 등락 순위가 가장 높은 업종 3곳을 같은 비중으로 사서 6개월(126거래일) 들었을 때 · 업종 ' + SE.n_sec + '개 · ' + e(SE.first) + '년~ · 비용 0.3% · ' + md(SE.at) + ' 검증</p>' +
                '<p class="pb-fc"><span>오른 비율 ' + SE.abs.up + '%</span><span>~2015 ' + SE.abs.a + '% · 2016~ ' + SE.abs.b + '%</span><span>아무 업종 평균 ' + SE.base.up + '%</span><span>평균 업종을 이긴 날 ' + SE.xs.up + '% · ' + sg(SE.xs.avg) + 'p</span><span class="dn">가장 약한 3곳 ' + SE.bot.up + '%</span><span class="dn">나쁜 10% ' + sg(SE.abs.bad10) + '</span></p>' +
                '<p>' + sv + wv + ' · 오늘 살아남은 종목으로 만든 업종 지수라 실제보다 좋게 나온 숫자예요</p>')]))); }
        var SC = o.score; if (SC && SC.bk && SC.bk.H && SC.bk.H.n){ /* 🧮 12/26 시장 점수판 — 조건 14가지(지수·종목 폭 8 + 공포지수·금리·신용·구리/금·달러 6)를 동시에 세기 · 서버 실험 k1226_score · 6개 시장 24칸 모두 미달 */
          var hh = SC.bk.H, ll = SC.bk.L, dd = hh.up - SC.base, xk = SC.ok ? "ok" : dd <= -3 ? "bad" : "so", xg = p7gap(hh.up, SC.base);
          sm.push("🧮 " + hh.up + "%"); ov.push(["p7x" + k, "🧮", "좋은 조건 점수판", hh.up + "%", xk]); rk.push(sx("p7x" + k, ln("🧮 " + pre + "조건 " + SC.n_cond + "가지 점수판 6개월", "", p7vs(xk, SC.ok ? "기준 통과" : "아무 날과 비슷", "아무 날 " + SC.base + "%"), hh.up + "%", ""),
            p7wrap([SC.ok ? p7vd("ok", "조건이 많이 켜진 날이 더 좋았어요", "미리 정한 기준을 통과했어요") : p7vd(xk, "좋은 조건을 많이 겹쳐도 소용없었어요", "조건이 거의 다 켜진 날에 사도 아무 날과 " + (dd < 3 && dd > -3 ? "차이가 없었어요" : "큰 차이가 없었어요") + "(" + sg(dd, 0) + "p)"),
              p7wh('지수 흐름·오르는 종목 수·공포지수·금리·달러 같은 <b>좋은 조건 ' + SC.n_cond + '가지</b>를 날마다 세어 봤어요. 많이 켜진 날 ' + ix + '를 사면 더 잘 올랐을까요?'),
              p7tt("💡 켜진 조건 수별 — 6개월 뒤 올라 있던 비율"),
              p7bar([["H", "거의 다 켜짐", "75%↑"], ["M2", "절반 넘게 켜짐", "50~75%"], ["M1", "절반 못 미침", "25~50%"], ["L", "거의 다 꺼짐", "25%↓"]].map(function(q){ var x = SC.bk[q[0]]; return x && x.n ? {l: q[1] + (x.n < 40 ? " ⚠" : ""), v: x.up, me: q[0] === "H"} : null; }).concat([{l: "아무 날", v: SC.base}]), xg[0], xg[1], "md"),
              ["M2", "M1", "L", "H"].some(function(q){ var x = SC.bk[q]; return x && x.n && x.n < 40; }) ? '<p class="p7-t">⚠ = 그런 날이 적어서 덜 믿을 만해요</p>' : "",
              ll && ll.n && ll.up - hh.up >= 3 ? p7nw("🙃", "오히려 <b>거의 다 꺼진 날(" + ll.up + "%)</b>이 더 높았어요 — 많이 빠진 뒤가 나쁘지 않았다는 뜻이에요") : "",
              p7fp('<p>지수가 200일선·50일선 위인지, 종목 절반이 평균선 위인지, 공포지수·미국 금리차·신용·구리/금·달러까지 조건 ' + SC.n_cond + '가지를 날마다 세어, 켜진 비율별로 6개월 뒤 지수(' + ix + ')가 오른 비율 · ' + md(SC.at) + ' 검증</p>' +
                '<p>' + (SC.ok ? '✅ 미리 정한 기준 통과' : dd < 3 ? '조건이 많이 켜진 날도 아무 날과 차이가 없었어요(' + sg(dd, 0) + 'p) — 기준 미달' : '조금 높지만(' + sg(dd, 0) + 'p) 70%·앞뒤 구간 기준 미달') +
                (ll && ll.n ? ' · 거의 다 꺼진 날 표본 ' + ll.n + '개' : '') + ' · 좋은 조건을 여러 개 겹쳐도 「지수가 오를 확률」은 거의 안 올라갔어요</p>')]))); }
        var SU = o.sue, UR = SU && SU.r; if (UR && UR.pos5 && UR.ev && UR.pos5.n){ /* 📣 12/27 사용자 「다른 종류의 자료까지 네가 다 찾아서 업그레이드」 — 가격 밖 자료 ①: 실적 서프라이즈(예상보다 잘 나온 실적) 묶음 6개월 · 서버 실험 k1226_sue·k1227_sue_* · 5개 시장 모두 합격 없음 */
          var d5 = UR.pos5.up - UR.ev.up, dn = UR.pos5.up - UR.neg.up, okS = (SU.pass || []).length > 0,
              uv = okS ? "✅ 미리 정한 기준 통과" : SU.thin ? "자료가 " + e(SU.first) + "년부터뿐이라 판정 못 함 — 좋았던 쪽 " + UR.pos5.up + "% · 전부 " + UR.ev.up + "% · 나빴던 쪽 " + UR.neg.up + "%"
                 : d5 >= 3 ? "예상보다 잘 나온 쪽이 조금 높았지만(" + sg(d5, 0) + "p) 앞·뒤 구간 70%·+5%p 기준에는 미달"
                 : "예상보다 잘 나온 종목만 골라도 오를 확률이 안 올랐어요(" + sg(d5, 0) + "p)" + (dn >= 4 ? " · 나쁘게 나온 쪽만 " + dn + "%p 낮음" : ""),
              uk = okS ? "ok" : SU.thin ? "few" : "so", ug = p7gap(UR.pos5.up, UR.ev.up, "실적 낸 종목 전부");
          sm.push("📣 " + UR.pos5.up + "%"); ov.push(["p7u" + k, "📣", "실적 좋은 종목", UR.pos5.up + "%", uk]); rk.push(sx("p7u" + k, ln("📣 " + pre + "실적이 예상보다 좋았던 종목 묶음 6개월", "", p7vs(uk, okS ? "기준 통과" : SU.thin ? "자료 적음" : d5 >= 3 ? "조금 높음" : "골라도 비슷", "실적 낸 종목 전부 " + UR.ev.up + "%" + (SU.thin ? " · " + e(SU.first) + "년~" : "")), UR.pos5.up + "%", ""),
            p7wrap([okS ? p7vd("ok", "실적 좋은 종목이 더 자주 올랐어요", "미리 정한 기준을 통과했어요")
                : SU.thin ? p7vd("few", "아직 판단할 수 없어요", "자료가 " + e(SU.first) + "년부터뿐이라 너무 짧아요")
                : d5 >= 3 ? p7vd("so", "조금 높지만 믿기엔 일러요", "실적이 잘 나온 쪽이 " + sg(d5, 0) + "p 높았지만 기준에는 못 미쳤어요")
                : p7vd("so", "실적 좋은 종목만 골라도 차이가 없어요", "오를 확률이 안 올랐어요(" + sg(d5, 0) + "p)" + (dn >= 4 ? " · 실적이 나빴던 종목만 " + dn + "%p 낮았어요" : "")),
              p7wh('실적 발표에서 <b>예상보다 5% 넘게 잘 번 회사</b>만 골라 똑같이 나눠 사서 6개월 들었을 때 이익이었던 비율이에요.'),
              p7tt("⚔️ 6개월 뒤 이익이었던 비율"),
              p7bar([{l: "예상보다 좋음", v: UR.pos5.up, me: 1}, {l: "두 번 연속 좋음", v: UR.pos2 && UR.pos2.up}, {l: "실적 낸 전부", v: UR.ev.up}, {l: "예상보다 나쁨", v: UR.neg && UR.neg.up, dn: 1}].concat(UR.k2 && UR.k2pos5 && UR.k2pos5.n ? [{l: "🧺 강한 묶음", v: UR.k2.up}, {l: "🧺 + 실적 좋음", v: UR.k2pos5.up}] : []), ug[0], ug[1], "md"),
              p7box("💰 100만원을 넣었다면 6개월 뒤 보통", [{l: "실적 좋았던 종목", v: p7won(UR.pos5.avg), c: cl(UR.pos5.avg)}, {l: "실적 낸 종목 전부", v: p7won(UR.ev.avg), c: cl(UR.ev.avg)}]),
              p7fp('<p>최근 석 달 안에 실적을 낸 종목 가운데 실제 이익이 예상보다 5%↑ 좋았던 종목을 같은 비중으로 6개월(126거래일) · 발표 다음 날부터 알았다고 침 · 종목 ' + SU.n_stock + '개 · ' + e(SU.first) + '년~ · 비용 0.3% · ' + md(SU.at) + ' 검증</p>' +
                '<p>' + uv + ' · 평균 수익은 ' + sg(UR.pos5.avg) + '(전부 ' + sg(UR.ev.avg) + ') · 야후가 지금 정리해 둔 서프라이즈 값이라 당시 예상과 조금 다를 수 있어요</p>')]))); }
        var FU = o.fund, FR = FU && FU.r; if (FR && FR.g15 && FR.fa && FR.g15.n){ /* 📑 12/27 가격 밖 자료 ②: 미국 SEC 공시 매출·이익 성장 묶음 6개월 · 공시일 기준(그날 알 수 있던 숫자만) · 서버 실험 k1226_fund · 합격 없음 */
          var dgf = FR.g15.up - FR.fa.up, okF = (FU.pass || []).length > 0, fk = okF ? "ok" : "so", fg = p7gap(FR.g15.up, FR.fa.up, "전부 산 것");
          sm.push("📑 " + FR.g15.up + "%"); ov.push(["p7f" + k, "📑", "매출 크는 회사", FR.g15.up + "%", fk]); rk.push(sx("p7f" + k, ln("📑 " + pre + "매출이 15%↑ 크는 회사 묶음 6개월", "", p7vs(fk, okF ? "기준 통과" : "확률은 비슷", "공시 있는 종목 전부 " + FR.fa.up + "%"), FR.g15.up + "%", ""),
            p7wrap([okF ? p7vd("ok", "빨리 크는 회사가 더 자주 올랐어요", "미리 정한 기준을 통과했어요")
                : p7vd("so", "더 자주 오르진 않고, 오를 때 더 크게 올라요", "오를 확률은 " + sg(dgf, 0) + "p · 대신 보통 수익은 " + sg(FR.g15.avg) + "(전부 " + sg(FR.fa.avg) + ") · 빠질 땐 더 깊게 빠져요"),
              p7wh('<b>매출이 1년 전보다 15% 넘게 큰 회사</b>만 골라 똑같이 나눠 사서 6개월 들었을 때 이익이었던 비율이에요(회사가 공시한 숫자 기준).'),
              p7tt("⚔️ 6개월 뒤 이익이었던 비율"),
              p7bar([{l: "매출 15%↑ 회사", v: FR.g15.up, me: 1}, {l: "성장도 빨라짐", v: FR.g15acc && FR.g15acc.up}, {l: "매출·이익 25%↑", v: FR.g25e && FR.g25e.up}, {l: "공시 종목 전부", v: FR.fa.up}, {l: "매출 줄어든 회사", v: FR.shr && FR.shr.up, dn: 1}], fg[0], fg[1], "md"),
              p7box("💰 100만원을 넣었다면 6개월 뒤", [{l: "크는 회사 보통", v: p7won(FR.g15.avg), c: cl(FR.g15.avg)}, {l: "전부 보통", v: p7won(FR.fa.avg), c: cl(FR.fa.avg)}, FR.g25e ? {l: "크는 회사 나쁠 때", v: p7won(FR.g25e.bad10), c: cl(FR.g25e.bad10), s: "전부 " + p7won(FR.fa.bad10)} : null]),
              p7fp('<p>회사가 공시한 분기 매출이 1년 전보다 15%↑ 늘어난 종목을 같은 비중으로 6개월 · 공시한 날 다음 거래일부터(그날 실제로 알 수 있던 숫자만) · 미국 ' + FU.n_stock + '종목 · ' + e(FU.first) + '년~ · 비용 0.3% · ' + md(FU.at) + ' 검증</p>' +
                '<p class="pb-fc"><span>매출 +15%↑ ' + FR.g15.up + '% · 평균 ' + sg(FR.g15.avg) + '</span><span>매출·이익 +25%↑ ' + FR.g25e.up + '% · 평균 ' + sg(FR.g25e.avg) + '</span><span>전부 ' + FR.fa.up + '% · 평균 ' + sg(FR.fa.avg) + '</span><span class="dn">나쁜 10% ' + sg(FR.g25e.bad10) + ' (전부 ' + sg(FR.fa.bad10) + ')</span></p>' +
                '<p>' + (okF ? '✅ 미리 정한 기준 통과' : '「확률」이 아니라 「크게 먹을 때 더 먹는」 쪽이에요') + ' · 오늘 살아남은 종목만 본 숫자라 실제보다 좋게 나와요</p>')]))); }
        var PL = o.plan; if (PL && (PL.idx || PL.k2)){ /* 🗺 12/27 사용자 「시장 업종 종목 수익 확률 70% 이상 달성하기 위한 모든 검증 및 플랜 수행해」 — 무엇을(6층) × 얼마나 오래(6개월~3년) × 어떻게(끝까지·나눠 사기·목표 매도) × 장 상태 격자 · 서버 실험 k1227_plan(6개 시장) · 층마다 가장 단순하고 짧은 합격 방법 하나 */
          var HN7 = {126: "6개월", 252: "1년", 504: "2년", 756: "3년"}, LN7 = {idx: "시장 통째로(" + ix + ")", sec3: "센 업종 3곳", k2: "🧺 강한 종목 묶음", one: "종목 하나"}, SH7 = {idx: "시장", sec3: "업종", k2: "묶음", one: "종목 하나"},
              rl7 = function(c){ return c.rule === "hold" ? "한 번에 사서 " + HN7[c.H] + " 들기" : c.rule === "split6" ? "한 달 간격 6번에 나눠 사서 " + HN7[c.H] : (c.rule === "tgt20" ? "+20%" : "+10%") + "에 닿으면 팔기(안 닿으면 " + HN7[c.H] + "까지)"; },
              S9 = (P7S && P7S.mk && P7S.mk[k]) || null, cur9 = (S9 && S9.cur) || (o.grp && o.grp.cur) || "", nowUp = cur9 === "m2", okN = 0, tot = 0, hd = [], body = "", fine = "", okL = [];
          ["idx", "sec3", "k2", "one"].forEach(function(u){ var r = PL[u]; if (!r || !r.sel) return; tot++; var c = r.sel, t = r.tgt, txt, head, sub;
            if (r.ok){ okN++; hd.push(SH7[u] + " " + HN7[c.H] + (c.state === "m2" ? "(지수 위)" : "")); okL.push(SH7[u]);
              head = '<em class="g">' + HN7[c.H] + ' 들면 ' + c.up + '%</em>';
              sub = (c.state === "m2" ? "☀️ 지수가 평균선 위일 때만 · " : "") + rl7(c) + ' · 100만원 → 보통 <b class="' + cl(c.avg) + '">' + p7won(c.avg) + '</b> · 가장 나빴을 때 <b class="' + cl(c.worst) + '">' + p7won(c.worst) + '</b>' +
                (c.state === "m2" && cur9 ? (nowUp ? ' · 지금 이 조건 맞음' : ' · <b>지금은 지수가 평균선 아래라 이 조건이 아님</b>') : '');
              txt = '✅ <b>' + LN7[u] + '</b> — ' + (c.state === "m2" ? "지수가 200일선·50일선 위일 때만, " : "") + rl7(c) + ' → 이익으로 끝난 비율 ' + c.up + '% (~2015 ' + c.a + '% · 2016~ ' + c.b + '%) · 평균 ' + sg(c.avg) + ' · 가장 나빴던 때 ' + sg(c.worst, 0) +
                (r.alt && r.alt.state === "m2" && r.alt.up != null ? ' · 지수가 평균선 위일 때만 사면 ' + r.alt.up + '%' : '') + (r.short ? ' · 지수 위일 때만이면 ' + HN7[r.short.H] + '로도 ' + r.short.up + '%' : ''); }
            else { hd.push(SH7[u] + " ✗");
              head = '<em class="b">방법 없음 · 최고 ' + c.up + '%</em>';
              sub = '아무리 오래 들어도 70%가 안 됐어요(가장 높은 게 ' + HN7[c.H] + (c.state === "m2" ? " · 지수 위일 때" : "") + ' ' + c.up + '%)';
              txt = '✗ <b>' + LN7[u] + '</b> — 70%가 되는 방법 없음 · 끝까지 들기 최고 ' + c.up + '%(' + HN7[c.H] + (c.state === "m2" ? " · 지수 위" : "") + ')' +
                (t && t.hold_avg != null ? ' · ' + (t.rule === "tgt20" ? "+20%" : "+10%") + ' 목표에 팔면 ' + t.up + '%로 보이지만 평균 수익이 ' + sg(t.avg) + '(끝까지 ' + sg(t.hold_avg) + ')로 줄어요 — 작은 이익을 자주, 큰 손실을 가끔 맞는 「겉보기」 확률' : ''); }
            body += '<div class="p7-pl ' + (r.ok ? "ok" : "no") + '"><p class="h"><b>' + (r.ok ? "✅ " : "✗ ") + LN7[u] + '</b>' + head + '</p>' +
              (r.tab && r.tab.length ? '<p class="tl">' + r.tab.map(function(x){ return '<span class="' + (x.ok ? "ok" : "") + '"><small>' + HN7[x.H] + '</small><b>' + x.up + '%</b></span>'; }).join("") + '</p>' : '') + '<p class="s">' + sub + '</p>' + (u === "k2" ? p7k2(k, "p") : "") + '</div>';
            fine += '<p>' + txt + '</p>'; });
          if (tot){ sm.unshift("🗺 " + okN + "/" + tot); ov.unshift(["p7p" + k, "🗺", "70% 되는 방법", okN + "/" + tot, okN ? "ok" : "bad"]); rk.unshift(sx("p7p" + k, ln("🗺 " + pre + "70%가 되는 방법 — 시장·업종·종목", "", p7vs(okN ? "ok" : "bad", hd.join(" · ")), okN + "/" + tot, ""),
            p7wrap([okN === tot ? p7vd("ok", tot + "가지 모두 70%가 되는 길이 있어요", "비결은 「무엇을」이 아니라 「얼마나 오래」였어요")
                : okN ? p7vd("ok", okL.join("·") + "은 70%가 되는 길이 있어요", tot + "가지 중 " + okN + "가지 · 비결은 「무엇을」이 아니라 「얼마나 오래」였어요")
                : p7vd("bad", "어떤 방법으로도 70%가 안 됐어요", "오래 들어도 · 나눠 사도 · 지수가 좋을 때만 사도 못 넘었어요"),
              p7wh('「무엇을 고르나」로는 70%가 안 됐어요. 그래서 <b>「얼마나 오래 들고 있나」</b>를 바꿔 봤어요. <b class="g">초록 칸</b> = 그만큼 들면 10번 중 7번 넘게 이익으로 끝난 기간이에요.'),
              body,
              p7fp('<p>「얼마나 오래 드나 · 나눠 사나 · 목표에 파나 · 지수가 평균선 위일 때만 사나」를 층마다 다 재서(' + e(PL.first) + '년~ · 비용 0.3% · ' + md(PL.at) + ' 검증), 미리 정한 기준(전체 70%↑ · 앞·뒤 구간 65%↑ · 평균 +)을 넘은 것 중 가장 단순하고 짧은 방법 하나씩만 적었어요. 칸 숫자는 한 번에 사서 끝까지 들었을 때 이익으로 끝난 비율이에요.</p>' + fine +
                '<p>시장(지수)은 실제 지수 그대로라 믿을 만하고, 업종·종목은 오늘 목록에 살아남은 종목으로 만든 숫자라 실제보다 좋게 나와요(기간이 길수록 더). 2~3년 숫자는 서로 겹치지 않는 구간이 7~10번뿐이에요. 과거에 그랬다는 뜻이지 앞으로의 약속이 아니에요.</p>')]))); } }
        var ovH = ov.length > 1 ? '<div class="p7-ov" role="list">' + ov.map(function(x){ return '<button type="button" role="listitem" class="' + x[4] + '" data-p7go="' + e(x[0]) + '"><i aria-hidden="true">' + x[1] + '</i><small>' + x[2] + '</small><b>' + x[3] + '</b><u>' + ({ok: "🟢 믿을 만", so: "🟡 비슷", few: "⚪ 표본 적음", bad: "🔵 낮음"}[x[4]] || "") + '</u></button>'; }).join("") + '</div>' : "";   /* 🎨 1/1 「모든 시장에 다 쉽게 그림으로」 — 시장마다 맨 위 한눈에 판(누르면 그 줄이 열림) */
        if (many && rk.length) rows.push(sx("p7m" + k, ln(o.name, "", smSay(sm), "", ""), ovH + '<div class="pb-sxl">' + rk.join("") + '</div>')); else { if (ovH) rows.push(ovH); rows = rows.concat(rk); } });
      if (!rows.length) return "";
      return grpH("🎯 이 시장의 솔직한 확률", "과거에 이렇게 샀다면 10번 중 몇 번 올랐나 · 칸을 누르면 그림 설명 · " + at + " 검증 · 보장 아님") + '<div class="pb-sxl">' + rows.join("") + '</div>'; } catch(z) { return ""; } }
  /* 🩹 12/31 사용자 「이건 대체 뭔 설명이야? 그림으로 업종을 설명한겨?」 — 시장 줄 요약이 「🗺 2/4 · 🚀 39% · 🌀 40% …」 그림+숫자뿐이라 뜻을 알 수 없었음
     → 말로: 「70% 되는 방법 4가지 중 2가지 합격 · 가장 높은 건 센 업종 3곳 73% · 가장 낮은 건 급반전 뒤 39% · 눌러서 8가지 다 보기」 (숫자는 그대로 · 새 계산 없음) */
  var SMN = {"🚀": "시장 급반전 뒤", "🌀": "코폭 신호 뒤", "🪂": "급락 반등", "🧺": "강한 종목 묶음", "🏭": "센 업종 3곳", "🧮": "조건 점수판", "📣": "실적 좋은 종목", "📑": "매출 크는 회사", "🎒": "추세 종목 5개"};
  function smSay(sm){
    var plan = "", L = [];
    (sm || []).forEach(function(t){ var m = /^(\S+)\s+(.+)$/.exec(String(t)); if (!m) return;
      if (m[1] === "🗺"){ var q = /^(\d+)\/(\d+)$/.exec(m[2]); plan = q ? "70% 되는 방법 " + q[2] + "가지 중 " + q[1] + "가지 합격" : ""; return; }
      var v = parseFloat(m[2]); if (isNaN(v) || !SMN[m[1]]) return; L.push({n: SMN[m[1]], v: v, t: m[2]}); });
    var out = []; if (plan) out.push(plan);
    if (L.length){ var hi = L.slice().sort(function(a, b){ return b.v - a.v; })[0], lo = L.slice().sort(function(a, b){ return a.v - b.v; })[0];
      out.push("가장 높은 건 " + hi.n + " " + hi.t);
      if (L.length > 1 && lo !== hi) out.push("가장 낮은 건 " + lo.n + " " + lo.t); }
    out.push("눌러서 " + (L.length + (plan ? 1 : 0)) + "가지 다 보기");
    return e(out.join(" · "));
  }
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
    function sx(id, line, full){ if (SXO["fp:" + id]) full = String(full).replace('<details class="p7-fp">', '<details class="p7-fp" open>'); return '<details class="pb-sx" data-sx="' + e(id) + '"' + (SXO[id] ? " open" : "") + '><summary>' + line + '<i aria-hidden="true">▾</i></summary><div class="pb-sxb">' + full + '</div></details>'; }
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
    var low = "";   /* ✂️ 12/28 비우기 — 🤝 두 목소리 뺌(사용자 「일단 빼고」 · 아래 if (0 && V) 를 if (V) 로 되돌리면 다시 나옴) */
    var vNews = V && V.rows.some(function(r){ return r.st !== "rule"; });
    if (0 && V) low += '<details class="pb-fold"' + (vNews ? " open" : "") + '><summary><b>🤝 두 목소리</b><span>' + e(V.sum) + '</span><i>▾</i></summary><div class="pb-v"><div class="pb-hd"><b>🤝 두 목소리</b><span>' + e(V.sum) + '</span></div>' + V.rows.map(function(r){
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
    /* 🩹 1/1 사용자 「화면 또 튄다」 — 줄을 눌러 펼치면(접으면) 열림 표시(open)만 달라진 글이 「바뀐 글」로 잡혀, 1~5초 뒤 오늘 칸 전체(5,000px)를 통째로 다시 그렸음
         → 위쪽 칸들이 잠깐 빠졌다 붙으며 화면이 출렁이고 보던 자리가 51px 밀림(재현: 줄 펼침 → 1.6초 뒤 scrollY 2287 → 1769 → … → 2236). 펼친 칸이 길어진 오늘 더 크게 보였음
         → 열림 표시만 다른 글이면 다시 그리지 않음(화면은 이미 손가락이 바꿔 놓은 그대로) */
    var hz = h.replace(/(<details\b[^>]*?) open(?=[ >])/g, "$1");
    if (el.__h !== h && el.__n === hz && el.firstChild) el.__h = h;
    if (el.__h !== h){
      // 🩹 12/16 다시 그릴 때(자료 도착·2분마다) 위쪽 칸 높이가 바뀌면 보던 자리가 튀었음 → 화면 맨 위 근처의 칸 제목을 기억했다가 같은 자리로
      var ak = null, at = 0;
      try { if (window.scrollY > 200){ var cs = el.querySelectorAll("[data-pbopen], .pb-fs, .pb-fg, .pb-fr .pb-f1, details.pb-sx[open]"); for (var i = 0; i < cs.length; i++){ var r = cs[i].getBoundingClientRect(); if (r.bottom > 60){ ak = (cs[i].getAttribute("data-pbopen") ? "o:" + cs[i].getAttribute("data-pbopen") : cs[i].getAttribute("data-sx") ? "s:" + cs[i].getAttribute("data-sx") : "t:" + cs[i].textContent.slice(0, 40)); at = r.top; break; } } } } catch(x) {}
      el.innerHTML = h; el.__h = h; el.__n = hz;
      if (ak){ try { var cs2 = el.querySelectorAll("[data-pbopen], .pb-fs, .pb-fg, .pb-fr .pb-f1, details.pb-sx[open]"); for (var j = 0; j < cs2.length; j++){ var k2 = cs2[j].getAttribute("data-pbopen") ? "o:" + cs2[j].getAttribute("data-pbopen") : cs2[j].getAttribute("data-sx") ? "s:" + cs2[j].getAttribute("data-sx") : "t:" + cs2[j].textContent.slice(0, 40); if (k2 === ak){ var d2 = cs2[j].getBoundingClientRect().top - at; if (Math.abs(d2) > 2) window.scrollTo(0, window.scrollY + d2); break; } } } catch(x) {} }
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
    var tabs = [["s", "30초", "세 줄"], ["m", "3분", "카드 4장"], ["f", "30분", "풀버전"]];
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
      var h = lenHtml(R);   /* ✂️ 12/28 비우기 — 🪞 어제 한 말 → 결과 뺌 */  if (top.__h !== h){ top.innerHTML = h; top.__h = h; }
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
    ".pb-sx[data-sx^=p7m]>summary{flex-wrap:nowrap!important;align-items:center!important}.pb-sx[data-sx^=p7m]>summary>strong{display:none!important}.pb-sx[data-sx^=p7m]>summary>i{margin-left:auto}.pb-sx[data-sx^=p7m] .sx-n small{display:block;margin-top:3px;line-height:1.45}" +   /* 🩹 12/31 시장 줄: 빈 숫자 칸 빼고 ▾ 는 오른쪽 */
    ".pb-sxl{display:grid;gap:6px}.pb-sx{background:var(--panel2);border-radius:12px;min-width:0}.pb-sx>summary{display:flex;align-items:center;gap:8px;padding:9px 11px;list-style:none;cursor:pointer;min-height:44px;box-sizing:border-box}.pb-sx>summary::-webkit-details-marker{display:none}" +
    ".pb-sx .sx-n{flex:1 1 auto;min-width:0;line-height:1.25}.pb-sx .sx-n b{font-size:15px;font-weight:900;word-break:keep-all}.pb-sx .sx-n small{display:block;margin-top:1px;font-size:12px;font-weight:700;color:var(--sub);word-break:keep-all}.pb-sx .sx-n small em,.pb-sx .sx-n small .sm{font-style:normal;white-space:nowrap}.pb-sx .sx-n small b{font-weight:900}.pb-sx .sx-n small b.up{color:var(--up,#e03131)}.pb-sx .sx-n small b.dn{color:var(--down,#1971c2)}" +
    ".pb-sx .sx-m{flex:0 1 auto;font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap;text-align:right}.pb-sx .sx-m b{font-weight:900}.pb-sx .sx-m b.up{color:var(--up,#e03131)}.pb-sx .sx-m b.dn{color:var(--down,#1971c2)}" +
    ".pb-sx>summary>strong{flex:0 0 auto;font-size:17px;font-weight:900;white-space:nowrap;min-width:3.6em;text-align:right}.pb-sx>summary>strong.up{color:var(--up,#e03131)}.pb-sx>summary>strong.dn{color:var(--down,#1971c2)}.pb-sx>summary>i{flex:none;font-style:normal;font-size:11px;color:var(--sub)}.pb-sx[open]>summary>i{transform:rotate(180deg)}" +
    ".pb-sxb{padding:0 11px 9px}.pb-sxb .pb-fr{padding:0;background:none}.pb-sxb .pb-fr p{margin:0}.pb-sxb .pb-fc{margin-top:5px}" +
    /* 🎨 1/1 솔직한 확률 펼친 칸 그림판(p7-*) — 판정 · 💡 · 맞대결 막대 · 점 그림 · 100만원 상자 · 지금 · 🔍 정확한 조건 */
    ".pb-sxb .p7{display:grid;gap:9px;padding-top:2px}.p7 p{margin:0}.p7 b.up,.p7 span.up b{color:var(--up,#e03131)}.p7 b.dn,.p7 span.dn b{color:var(--down,#1971c2)}.p7 b.g{color:#2f9e44}" +
    ".p7-vd{display:flex;align-items:center;gap:10px;border-radius:13px;padding:10px 12px;background:var(--panel)}.p7-vd>i{font-style:normal;font-size:20px;line-height:1;flex:none}.p7-vd>span{min-width:0}.p7-vd b{display:block;font-size:16px;font-weight:900;line-height:1.3;word-break:keep-all}.p7-vd small{display:block;font-size:13px;color:var(--sub);font-weight:700;line-height:1.4;margin-top:2px;word-break:keep-all}" +
    ".p7-vd.ok{background:rgba(47,158,68,.14)}.p7-vd.ok b{color:color-mix(in srgb,#2f9e44 78%,var(--text))}.p7-vd.so{background:rgba(245,159,0,.15)}.p7-vd.so b{color:color-mix(in srgb,#e8890c 62%,var(--text))}.p7-vd.bad{background:rgba(57,135,229,.14)}.p7-vd.bad b{color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}.p7-vd.few{box-shadow:inset 0 0 0 1.5px var(--line)}" +
    ".p7-w{display:flex;gap:8px;font-size:14px;line-height:1.55;color:var(--text);word-break:keep-all}.p7-w>i{font-style:normal;flex:none}.p7-w b{font-weight:900}" +
    ".p7-t{font-size:13px;font-weight:900;color:var(--sub);margin-top:3px!important;word-break:keep-all}" +
    ".p7-du{display:grid;gap:7px}.p7-du>p{display:grid;grid-template-columns:6.6em minmax(0,1fr) auto;align-items:center;gap:4px 8px;font-size:13px;font-weight:800;color:var(--sub)}.p7-du>p>span{min-width:0;line-height:1.25;word-break:keep-all}.p7-du>p>span small{font-size:13px;font-weight:700;opacity:.8;margin-left:5px}" +
    ".p7-du>p>i{display:block;width:100%;height:13px;border-radius:999px;background:var(--panel);overflow:hidden}.p7-du>p>i>u{display:block;height:100%;border-radius:999px;background:color-mix(in srgb,var(--sub) 50%,transparent);text-decoration:none}.p7-du>p>b{min-width:3em;font-size:15px;font-weight:900;text-align:right;color:var(--text);white-space:nowrap}" +
    ".p7-du>p.me>span{color:var(--text);font-weight:900}.p7-du>p.me>i{height:16px}.p7-du>p.me>i>u{background:linear-gradient(90deg,color-mix(in srgb,var(--up,#e03131) 55%,transparent),var(--up,#e03131))}.p7-du>p.me>b{font-size:18px;color:var(--up,#e03131)}.p7-du>p.dn>i>u{background:color-mix(in srgb,var(--down,#1971c2) 60%,transparent)}" +
    ".p7-du.md>p{grid-template-columns:8.6em minmax(0,1fr) auto}.p7-du.lg>p{grid-template-columns:minmax(0,1fr) auto}.p7-du.lg>p>span{grid-column:1/-1}.p7-du>p.now{background:var(--panel);border-radius:11px;padding:7px 9px;margin:0 -9px}.p7-du>p>span>em{font-style:normal;font-size:13px;font-weight:900;color:#fff;background:var(--up,#e03131);border-radius:6px;padding:1px 6px;margin-right:6px}" +
    ".p7-du>em.tg{font-style:normal;justify-self:start;font-size:13px;font-weight:800;border-radius:999px;padding:4px 11px;background:var(--panel);color:var(--sub);word-break:keep-all}.p7-du>em.tg.g{background:rgba(47,158,68,.14);color:color-mix(in srgb,#2f9e44 78%,var(--text))}.p7-du>em.tg.b{background:rgba(57,135,229,.14);color:color-mix(in srgb,var(--down,#1971c2) 80%,var(--text))}" +
    ".p7-dt{display:grid;gap:5px}.p7-dt .d{display:flex;flex-wrap:wrap;gap:5px}.p7-dt .d i{width:16px;height:16px;border-radius:50%;background:var(--up,#e03131)}.p7-dt .d i.x{background:none;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--sub) 55%,transparent)}.p7-dt.sm .d{gap:4px}.p7-dt.sm .d i{width:13px;height:13px}.p7-dt .c{font-size:13.5px;color:var(--sub);font-weight:700}.p7-dt .c b{color:var(--text);font-weight:900;font-size:15px}.p7-dt .c small{font-size:13px}" +
    ".p7-wn{display:grid;grid-template-columns:repeat(auto-fit,minmax(98px,1fr));gap:6px}.p7-wn>span{background:var(--panel);border-radius:12px;padding:8px 6px;text-align:center;min-width:0}.p7-wn small{display:block;font-size:13px;font-weight:700;color:var(--sub);line-height:1.3;word-break:keep-all}.p7-wn b{display:block;font-size:16px;font-weight:900;white-space:nowrap;margin-top:2px;letter-spacing:-.02em}.p7-wn small.s{margin-top:1px}" +
    ".p7-hs{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:5px}.p7-hs>span{background:var(--panel);border-radius:10px;padding:6px 3px;text-align:center;min-width:0}.p7-hs small{display:block;font-size:13px;font-weight:700;color:var(--sub);white-space:nowrap;letter-spacing:-.03em}.p7-hs b{display:block;font-size:14px;font-weight:900;white-space:nowrap;letter-spacing:-.03em}.p7-hs>span.up{background:rgba(224,49,49,.09)}.p7-hs>span.dn{background:rgba(25,113,194,.1)}" +
    ".p7-nw{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;line-height:1.5;color:var(--sub);font-weight:700;border-left:3px solid var(--acc,#7c9cff);padding:2px 0 2px 9px;word-break:keep-all}.p7-nw>i{font-style:normal;flex:none}.p7-nw b{color:var(--text);font-weight:900}.p7-nw b.up{color:var(--up,#e03131)}.p7-nw b.dn{color:var(--down,#1971c2)}" +
    ".p7-pl{background:var(--panel);border-radius:13px;padding:10px 11px;display:grid;gap:7px}.p7-pl .h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 8px}.p7-pl .h b{font-size:15px;font-weight:900;word-break:keep-all}.p7-pl .h em{font-style:normal;font-size:13px;font-weight:900;border-radius:999px;padding:3px 10px;white-space:nowrap}.p7-pl .h em.g{background:rgba(47,158,68,.16);color:color-mix(in srgb,#2f9e44 78%,var(--text))}.p7-pl .h em.b{background:var(--panel2);color:var(--sub)}" +
    ".p7-pl .tl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.p7-pl .tl span{border-radius:9px;padding:5px 2px;text-align:center;background:var(--panel2)}.p7-pl .tl small{display:block;font-size:13px;font-weight:700;color:var(--sub)}.p7-pl .tl b{display:block;font-size:15px;font-weight:900;color:var(--sub)}.p7-pl .tl span.ok{background:#2f9e44}.p7-pl .tl span.ok small,.p7-pl .tl span.ok b{color:#fff}.p7-pl .s{font-size:13px;color:var(--sub);line-height:1.45;font-weight:700;word-break:keep-all}.p7-pl .s b{font-weight:900;color:var(--text)}.p7-pl.no{opacity:.86}" +
    ".pb-sx[data-sx^=p7] .sx-n small .sm{white-space:normal!important}.pb-sxb .p7{container-type:inline-size}.p7-pl .tl b,.p7-pl .tl small{white-space:nowrap;letter-spacing:-.04em}.p7-pl .tl b{font-size:14px}" +
    "@container (max-width:262px){.p7-du>p,.p7-du.md>p{grid-template-columns:minmax(0,1fr) auto}.p7-du>p>span{grid-column:1/-1}.p7-pl{padding:9px 7px}.p7-pl .tl{gap:3px}}" +
    ".p7-ov{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px;margin-bottom:2px}.pb-sxb>.p7-ov{margin-bottom:8px}.p7-ov>button{appearance:none;-webkit-appearance:none;border:0;font:inherit;color:inherit;cursor:pointer;text-align:left;background:var(--panel2);border-radius:13px;padding:9px 9px 8px;min-width:0;display:grid;gap:1px;min-height:44px}.pb-sxb>.p7-ov>button{background:var(--panel)}" +
    ".p7-ov>button>i{font-style:normal;font-size:18px;line-height:1.1}.p7-ov>button>small{font-size:13px;font-weight:800;color:var(--sub);line-height:1.25;word-break:keep-all;min-height:2.5em}.p7-ov>button>b{font-size:21px;font-weight:900;letter-spacing:-.02em;line-height:1.2}.p7-ov>button>u{text-decoration:none;font-size:13px;font-weight:800;color:var(--sub);white-space:nowrap}" +
    ".p7-ov>button.ok{box-shadow:inset 0 3px 0 #2f9e44}.p7-ov>button.ok>b{color:color-mix(in srgb,#2f9e44 78%,var(--text))}.p7-ov>button.so{box-shadow:inset 0 3px 0 #f0a020}.p7-ov>button.bad{box-shadow:inset 0 3px 0 var(--down,#1971c2)}.p7-ov>button.bad>b{color:var(--down,#1971c2)}.p7-ov>button.few{box-shadow:inset 0 3px 0 var(--line)}.p7-ov>button.few>b{color:var(--sub)}.p7-ov>button:active{transform:scale(.97)}" +
    ".p7-kb{display:grid;gap:7px;min-width:0}.p7-kb .p7-t b{color:var(--text);font-size:15px}.p7-kb .p7-t small{font-size:13px;font-weight:700;margin-left:3px}.p7-k2{display:flex;flex-wrap:wrap;gap:5px;margin:0}.p7-k2>span{display:inline-flex;align-items:baseline;gap:5px;max-width:100%;background:var(--panel);border-radius:10px;padding:5px 9px;font-size:13.5px;line-height:1.3}.p7-pl .p7-k2>span{background:var(--panel2)}.p7-k2>span>b{font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.p7-k2>span>i{font-style:normal;font-size:13px;color:var(--sub);font-weight:700;flex:none;white-space:nowrap}.p7-k2>span>em{font-style:normal;font-weight:900;font-size:13px;white-space:nowrap}.p7-k2 em.up{color:var(--up,#e03131)}.p7-k2 em.dn{color:var(--down,#1971c2)}" +
    ".p7-ks{font-size:13px;color:var(--sub);line-height:1.5;margin:0;word-break:keep-all}.p7-ks b{color:var(--text)}.p7-mo>summary{list-style:none;cursor:pointer;font-size:13.5px;font-weight:800;color:var(--sub);min-height:40px;display:flex;align-items:center;gap:5px}.p7-mo>summary::-webkit-details-marker{display:none}.p7-mo>summary>i{font-style:normal;font-size:11px}.p7-mo[open]>summary>i{transform:rotate(180deg)}" +
    ".p7-fp{font-size:13px;color:var(--sub);line-height:1.5}.p7-fp>summary{list-style:none;cursor:pointer;font-weight:800;min-height:40px;display:flex;align-items:center;gap:5px;border-top:1px dashed var(--line);margin-top:2px}.p7-fp>summary::-webkit-details-marker{display:none}.p7-fp>summary>i{font-style:normal;font-size:11px;margin-left:auto}.p7-fp[open]>summary>i{transform:rotate(180deg)}.p7-fp>div{display:grid;gap:6px;padding-bottom:4px}.p7-fp .pb-fc{margin-top:0!important}.p7-fp .pb-fc span{font-size:13px;white-space:normal}" +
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
