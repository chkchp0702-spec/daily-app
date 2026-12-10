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
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "미국 S&P500", nikkei: "닛케이", shanghai: "상해", shenzhen: "심천", star50: "과창판", chinext: "창업판", hsi: "항셍", hscei: "항셍 H주", hstech: "항셍테크", sox: "미 반도체"};
  var ORD = ["sp500", "kospi", "kosdaq", "nikkei", "shanghai", "shenzhen", "star50", "chinext", "hsi", "hscei", "hstech", "sox"];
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
    var F = (S && S.facts && S.facts[k]) || null, g = gOf(k);
    if (!F && !g) return null;
    var now = null, nowSrc = "";
    if (g && g.line != null && g.dist != null){ now = g.line / (1 + g.dist / 100); nowSrc = "지금"; }
    else if (g && g.line != null && g.ddn != null){ now = g.line / (1 - g.ddn / 100); nowSrc = "지금"; }
    else if (F && F.close){ now = F.close; nowSrc = md(F.asof) + " 종가"; }
    if (!now) return null;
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
      q.same = q.items.length > 1;
    });
    return {k: k, now: now, nowSrc: nowSrc, g: g, F: F, grp: grp};
  }

  function floorHtml(q){
    var vs = q.items.map(function(x){ return n0(x.v); }).filter(function(v, i, a){ return a.indexOf(v) === i; });
    var names = [], seen = {};
    q.items.forEach(function(x){ if (!seen[x.name]){ seen[x.name] = 1; names.push(x.name); } });
    var nm = names.join(" = ");
    var txt = q.items.filter(function(x){ return x.txt; }).map(function(x){ return (q.same ? "<b>" + e(x.name) + "</b> " : "") + e(x.txt) + (x.src ? ' <small>(' + e(x.src) + ')</small>' : ''); });
    var cls = "lv-f" + (q.mag ? " mag" : q.items.some(function(x){ return x.kind === "rule"; }) ? " rule" : q.gex ? " gex" : "");
    return '<div class="' + cls + '"><span class="lv-d ' + (q.d >= 0 ? "up" : "dn") + '">' + sg(q.d) + '</span><div class="lv-b">' +
      (q.mag ? '<p class="lv-mg">🧲 겹친 층 — 규칙선과 감마 전환선 차이 ' + (Math.abs(q.items[0].v / q.items[q.items.length - 1].v - 1) * 100).toFixed(2) + '%</p>' : '') +
      '<p class="lv-n"><b>' + e(nm) + '</b><em>' + vs.join(" / ") + '</em></p>' +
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
    if (mag) h = '<p class="lv-hl">🧲 오늘 <b>' + (n0(lo) === n0(hi) ? n0(lo) : n0(lo) + "~" + n0(hi)) + '</b> 층에 규칙선과 딜러 감마 전환선이 겹쳐 있어요 — 지금보다 ' + sg(mag.d) + '. 규칙은 그 층에서 몫이 바뀌고, 감마는 그 층을 기준으로 흔들림의 성격이 바뀌는 자리(어림)예요.</p>' + h;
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
    ".lv-hl{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.45);font-size:13.5px;line-height:1.5}" +
    ".lv-sh{position:relative;padding-left:14px;margin:4px 0 8px}.lv-sh:before{content:'';position:absolute;left:4px;top:0;bottom:0;width:3px;border-radius:3px;background:var(--line)}" +
    ".lv-gap{display:block}" +
    ".lv-f{display:flex;gap:8px;align-items:flex-start;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:7px 10px;position:relative}" +
    ".lv-f:before{content:'';position:absolute;left:-14px;top:15px;width:12px;height:2px;background:var(--sub)}" +
    ".lv-f.rule{border-color:var(--acc)}.lv-f.gex{border-style:dashed}" +
    ".lv-f.mag{border:2px solid #f59e0b;background:rgba(245,158,11,.10)}" +
    ".lv-d{flex:0 0 60px;white-space:nowrap;font-size:12.5px;font-weight:800;text-align:right;padding-top:1px}" +
    ".lv-b{flex:1;min-width:0}.lv-b p{margin:0}.lv-n{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}.lv-n em{font-style:normal;font-weight:800;white-space:nowrap}" +
    ".lv-t{font-size:12px;color:var(--sub);line-height:1.45;margin-top:2px!important}.lv-t small{font-size:11px}" +
    ".lv-mg{font-size:12px;font-weight:800;color:#f59e0b;margin-bottom:2px!important}" +
    ".lv-now{display:flex;align-items:baseline;gap:8px;padding:8px 12px;border-radius:12px;background:var(--acc);color:#fff;position:relative}" +
    ".lv-now:before{content:'';position:absolute;left:-17px;top:12px;width:9px;height:9px;border-radius:50%;background:var(--acc)}" +
    ".lv-now span{font-size:13px;font-weight:700}.lv-now b{font-size:18px}.lv-now small{font-size:11.5px;opacity:.9}" +
    ".lv-note{font-size:11.5px;color:var(--sub);line-height:1.5;margin:8px 2px 4px}";
  D.head.appendChild(st);
})();
