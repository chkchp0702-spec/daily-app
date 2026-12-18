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
