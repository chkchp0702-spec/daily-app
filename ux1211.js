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
