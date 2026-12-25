/* 📈 12/25 A12/25-1 「종목을 열자마자 손가락으로 훑는 1년 차트 — 배경에 '그 시장 지수가 50일선 위/아래였던 때' 띠」 (사용자 12/25 「네 추천대로 진행」)
   종목리포트 맨 위 🚥 규칙 줄(ux1221) 바로 아래에 어두운 1년 차트 한 장:
     · 머리: 지금 가격(크게) · 1년 등락 · 종가 날짜(장중이면 실시간)
     · 선: 이 종목 1년 주간 종가(opdata p 조각 — 아래 흰 PDF 미리보기 그래프와 같은 자료)
     · 배경 띠: 그 종목 시장 지수(코스피·코스닥·S&P500·닛케이·항셍·상해…)가 그 주에 50일선 위면 옅은 초록, 아래면 회색
       (archive/x/ix_band.json — pb_today.py 가 6시간마다 13곳 지수 종가·50일선을 날짜와 함께 씀)
     · 손가락으로 훑으면: 그 주 날짜 · 종목 값 · 지수 값 · 「50일선 위/아래」
     · 한 줄: 띠로 나눠 본 1년 — 초록 주 n개 동안 ±% · 회색 주 m개 동안 ±% (지난 흐름일 뿐)
   ⚠️ 띠는 「지수 50일선 위·아래」 하나만 본 것 — 앱 규칙(🚥 줄)과 같지 않음. 오늘 띠와 규칙이 엇갈리면 그렇다고 적고 「판단은 🚥 규칙 줄」.
   보고 때와 다른 점: 흰 PDF 미리보기 안 그래프는 남김(PDF 로 나가는 문서라 빼면 PDF 에서도 빠짐) · 띠 이름을 「규칙」이 아니라 「지수 50일선 위·아래」로(날짜별 실제 규칙은 폰 자료로 다시 못 셈).
   새 판정·매수 권유 없음. 끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (pb_today.py 의 ix_band 는 남아도 무해) */
(function(){
  var D = document, CUR = null, BAND = null, HINT = '<span class="yc-hint">👆 차트를 손가락으로 훑으면 그 주 값이 여기 나와요</span>';
  var NM = {kospi: "코스피", kosdaq: "코스닥", sp500: "S&P500", nikkei: "닛케이", hsi: "항셍", shanghai: "상해종합", shenzhen: "심천성분", star50: "과창판50", chinext: "창업판"};
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v, d){ var a = Math.abs(v).toFixed(d == null ? 1 : d); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a; }
  function keyOf(c){
    c = String(c || "").toUpperCase();
    if (/\.KS$/.test(c)) return "kospi"; if (/\.KQ$/.test(c)) return "kosdaq"; if (/\.T$/.test(c)) return "nikkei"; if (/\.HK$/.test(c)) return "hsi";
    if (/\.SS$/.test(c)) return /^688/.test(c) ? "star50" : "shanghai"; if (/\.SZ$/.test(c)) return /^30[01]/.test(c) ? "chinext" : "shenzhen";
    return /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "sp500" : null;
  }
  function unitOf(c){ c = String(c || "").toUpperCase(); return /\.K[SQ]$/.test(c) ? "원" : /\.T$/.test(c) ? "엔" : /\.HK$/.test(c) ? "홍콩달러" : /\.S[SZ]$/.test(c) ? "위안" : /^[A-Z][A-Z0-9\-]{0,6}$/.test(c) ? "달러" : ""; }
  function fp(v, u){ if (window.fmtPrice) return fmtPrice(v, u); return (+v).toLocaleString("en-US", {maximumFractionDigits: 2}) + (u ? " " + u : ""); }
  function ix(v){ return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 100) / 100).toLocaleString("en-US"); }
  function dd(s){ return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); }
  function iso(t){ return new Date(t).toISOString().slice(0, 10); }
  function md(t){ var d = new Date(t); return (d.getUTCMonth() + 1) + "/" + d.getUTCDate(); }
  function gj(u, ttl){ return (window.getJSON ? getJSON(u, {ttl: ttl}) : fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; }); }
  function band(){ return BAND || (BAND = gj("archive/x/ix_band.json?" + Math.floor(Date.now() / 1800000), 1800000).then(function(j){ if (!j) BAND = null; return j; })); }
  function pOf(sym){
    var sh = window.opShard ? opShard(sym) : null; if (!sh || !window.OPD) return Promise.resolve(null);
    var P = window.OPP && OPP[sh] ? Promise.resolve(OPP[sh]) : gj(OPD + "p/" + sh + ".json", 3600000).then(function(j){ if (j && window.OPP) OPP[sh] = j; return j; });
    return P.then(function(j){ var p = j && j[sym]; if (p && window.LIVEPX) try { p = LIVEPX.apply(sym, p); } catch(x) {} return p || null; });
  }
  function grid(){
    try { if (window.__ezE && __ezE.grid && __ezE.grid.length) return Promise.resolve(__ezE.grid); } catch(x) {}
    return (window.__sayModel ? __sayModel() : Promise.resolve(null)).then(function(M){ return M && M.easy && M.easy.grid || null; }).catch(function(){ return null; });
  }

  /* 지수 띠: 주 날짜 → 그날까지 마지막 종가의 50일선 위(1)/아래(0)/모름(null) */
  function mkIdx(B){
    if (!B || !B.t || !B.t.length) return null;
    var s = dd(B.s), T = B.t.map(function(x){ return s + x * 864e5; });
    return function(t){
      var lo = 0, hi = T.length - 1, j = -1;
      if (t < T[0]) return null;
      while (lo <= hi){ var m = (lo + hi) >> 1; if (T[m] <= t){ j = m; lo = m + 1; } else hi = m - 1; }
      if (j < 0 || t - T[j] > 10 * 864e5) return null;
      var c = B.c[j], a = B.m[j];
      return {c: c, m: a, up: a == null ? null : (c >= a ? 1 : 0), d: T[j]};
    };
  }

  function build(sym, p, B, G){
    var vals = (p[6] || []).slice(), n = vals.length; if (n < 8) return null;
    if (p[1] != null) vals[n - 1] = p[1];                         // 장중이면 마지막 점 = 지금 값
    var u = unitOf(sym), k = keyOf(sym), IB = B && B.mk && k ? B.mk[k] : null, at = mkIdx(IB), nm = NM[k] || "지수";
    var tEnd = dd(p[0]), W = [];
    for (var i = 0; i < n; i++){ var t = tEnd - (n - 1 - i) * 7 * 864e5; W.push({t: t, v: vals[i], x: at ? at(t) : null}); }
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rg = (hi - lo) || 1;
    var SW = 340, SH = 132, pl = 4, pr = 4, pt = 8, pb = 16, st = (SW - pl - pr) / (n - 1);
    var X = function(i){ return pl + i * st; }, Y = function(v){ return pt + (hi - v) / rg * (SH - pt - pb); };
    var up = vals[n - 1] >= vals[0], col = up ? "var(--up,#e66767)" : "var(--down,#3987e5)";
    var s = '<svg viewBox="0 0 ' + SW + ' ' + SH + '" class="yc-svg" role="img" aria-label="1년 주가 · 배경은 ' + e(nm) + ' 50일선 위 아래">';
    // 배경 띠(같은 상태가 이어지면 한 덩어리)
    var run = null;
    function flush(endI){ if (!run || run.up == null) return; var a = Math.max(pl, X(run.i) - st / 2), b = Math.min(SW - pr, X(endI) + st / 2);
      s += '<rect x="' + a.toFixed(1) + '" y="' + pt + '" width="' + Math.max(0.5, b - a).toFixed(1) + '" height="' + (SH - pt - pb) + '" class="' + (run.up ? "yc-g" : "yc-r") + '"/>'; }
    for (i = 0; i < n; i++){ var uu = W[i].x ? W[i].x.up : null; if (!run || run.up !== uu){ if (run) flush(i - 1); run = {i: i, up: uu}; } }
    flush(n - 1);
    var line = W.map(function(w, i){ return X(i).toFixed(1) + "," + Y(w.v).toFixed(1); }).join(" ");
    s += '<polygon points="' + X(0).toFixed(1) + ',' + (SH - pb) + ' ' + line + ' ' + X(n - 1).toFixed(1) + ',' + (SH - pb) + '" fill="' + col + '" opacity="0.10"/>';
    s += '<polyline points="' + line + '" fill="none" stroke="' + col + '" stroke-width="1.9" stroke-linejoin="round"/>';
    s += '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(vals[n - 1]).toFixed(1) + '" r="3.2" fill="' + col + '"/>';
    s += '<text x="' + pl + '" y="' + (SH - 3) + '" class="yc-ax">' + iso(W[0].t).slice(2).replace(/-/g, ".") + '</text><text x="' + (SW - pr) + '" y="' + (SH - 3) + '" class="yc-ax" text-anchor="end">' + iso(tEnd).slice(2).replace(/-/g, ".") + '</text>';
    s += '<line class="yc-cur" x1="0" x2="0" y1="' + pt + '" y2="' + (SH - pb) + '" style="display:none"/><circle class="yc-dot" r="4" cx="0" cy="0" fill="' + col + '" style="display:none"/></svg>';
    // 띠로 나눠 본 1년(그 주 시작 때 띠 색으로 그 주 등락을 나눔)
    var gA = 1, rA = 1, gN = 0, rN = 0;
    for (i = 1; i < n; i++){ var b0 = W[i - 1].x; if (!b0 || b0.up == null || !(W[i - 1].v > 0)) continue; var r = W[i].v / W[i - 1].v; if (b0.up){ gA *= r; gN++; } else { rA *= r; rN++; } }
    var now = W[n - 1].x, g = G && k ? G.filter(function(z){ return z.key === k; })[0] : null, sh = g ? g.share : null;
    var chg = (vals[n - 1] / vals[0] - 1) * 100;
    var h = '<div class="yc" data-yc="' + e(sym) + '">';
    h += '<div class="yc-hd"><b class="yc-px">' + e(fp(vals[n - 1], u)) + '</b><span class="' + (up ? "yc-up" : "yc-dn") + '">1년 ' + sg(chg) + '%</span><small>' + (p.lv ? e(p.lv) + " 실시간" : md(tEnd) + " 종가") + '</small></div>';
    h += '<div class="yc-tip" aria-live="polite">' + HINT + '</div><div class="yc-box">' + s + '</div>';
    if (IB && at){
      h += '<div class="yc-lg"><span><i class="yc-g"></i>' + e(nm) + ' 50일선 위</span><span><i class="yc-r"></i>아래</span></div>';
      if (gN + rN >= 8) h += '<p class="yc-t">띠로 나눠 본 1년 — <b class="yc-g2">초록 주 ' + gN + '개 동안 ' + sg((gA - 1) * 100) + '%</b> · <b class="yc-r2">회색 주 ' + rN + '개 동안 ' + sg((rA - 1) * 100) + '%</b>' +
        (now && now.up != null ? ' · 지금은 ' + (now.up ? "초록(" + nm + " 50일선 위)" : "회색(" + nm + " 50일선 아래)") : '') + '</p>';
      var clash = now && now.up != null && sh != null && ((now.up === 1 && sh <= 0) || (now.up === 0 && sh >= 100));
      h += '<p class="yc-n">' + (clash ? '⚠️ 오늘은 띠(' + nm + ' 50일선 ' + (now.up ? "위" : "아래") + ')와 앱 규칙(주식 ' + sh + '%)이 달라요 — 판단은 위 🚥 규칙 줄 · ' : '') +
        '띠 = 지수가 50일선 위·아래였던 때만 본 것(앱 규칙과 같지 않을 수 있음) · 주간 종가 · 지난 흐름일 뿐 앞일 보장 아님</p>';
    } else {
      h += '<p class="yc-n">주간 종가 · ' + (k ? "지수 띠 자료를 아직 못 받았어요" : "이 시장은 지수 띠가 없어요(앱 13곳 밖)") + '</p>';
    }
    h += '</div>';
    return {html: h, W: W, X: X, Y: Y, st: st, n: n, u: u, nm: nm, SW: SW};
  }

  function wire(box, M){
    var svg = box.querySelector(".yc-svg"), tip = box.querySelector(".yc-tip"), cur = svg.querySelector(".yc-cur"), dot = svg.querySelector(".yc-dot"), T = null;
    function show(cx){
      var r = svg.getBoundingClientRect(); if (!r.width) return;
      var x = (cx - r.left) / r.width * M.SW, i = Math.max(0, Math.min(M.n - 1, Math.round((x - M.X(0)) / M.st))), w = M.W[i];
      cur.setAttribute("x1", M.X(i)); cur.setAttribute("x2", M.X(i)); cur.style.display = "";
      dot.setAttribute("cx", M.X(i)); dot.setAttribute("cy", M.Y(w.v)); dot.style.display = "";
      var b = w.x, last = i === M.n - 1;
      tip.innerHTML = '<b>' + (last ? "지금" : md(w.t) + " 주") + '</b> ' + e(fp(w.v, M.u)) + (b ? ' · ' + e(M.nm) + ' ' + ix(b.c) + (b.up == null ? '' : ' <em class="' + (b.up ? "yc-g2" : "yc-r2") + '">50일선 ' + (b.up ? "위" : "아래") + '</em>') : '');
      tip.classList.add("on");
      clearTimeout(T);
    }
    function hide(){ clearTimeout(T); T = setTimeout(function(){ cur.style.display = "none"; dot.style.display = "none"; tip.classList.remove("on"); tip.innerHTML = HINT; }, 2500); }
    var act = false;
    svg.addEventListener("pointerdown", function(ev){ act = true; show(ev.clientX); });
    svg.addEventListener("pointermove", function(ev){ if (act || ev.pointerType === "mouse") show(ev.clientX); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function(t){ svg.addEventListener(t, function(){ act = false; hide(); }); });
  }

  /* 📐 등락 세 조각(app.b06 decompMount)이 나중에 🚥 바로 뒤로 끼어들어도 차트를 🚥 바로 아래 자리로 되돌림(15초 동안만) */
  function keep(host, box){
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function(){ var v = host.querySelector(".vd"); if (!box.isConnected){ mo.disconnect(); return; } if (v && v.parentNode === host && v.nextSibling !== box) host.insertBefore(box, v.nextSibling); });
    mo.observe(host, {childList: true}); setTimeout(function(){ mo.disconnect(); }, 15000);
  }
  function mount(sym){
    if (CUR !== sym) return;
    var t0 = Date.now(), data = Promise.all([pOf(sym), band(), grid()]);
    (function f(){
      if (CUR !== sym) return;
      var vd = D.querySelector("#opsig .vd");
      var host = vd ? vd.parentNode : null;
      if (!vd && Date.now() - t0 > 5000){ var o = D.getElementById("opsig"); if (o && o.isConnected && o.innerHTML) { host = o; } }
      if (!host){ if (Date.now() - t0 < 20000) setTimeout(f, 250); return; }
      if (host.querySelector('.yc[data-yc="' + sym.replace(/"/g, "") + '"]')) return;
      data.then(function(r){
        if (CUR !== sym || !host.isConnected || host.querySelector(".yc")) return;
        var p = r[0]; if (!p) return;
        var M = build(sym, p, r[1], r[2]); if (!M) return;
        var w = D.createElement("div"); w.innerHTML = M.html; var box = w.firstChild;
        var v2 = host.querySelector(".vd");
        if (v2 && v2.parentNode === host) host.insertBefore(box, v2.nextSibling); else host.insertBefore(box, host.firstChild);
        wire(box, M);
        keep(host, box);
      });
    })();
  }
  var OLD = window.sigBadges;
  if (typeof OLD === "function") window.sigBadges = function(sym){
    var p = OLD.apply(this, arguments);
    try { if (sym){ CUR = sym; mount(sym); } else CUR = null; } catch(x) {}
    return p;
  };
  var css = D.createElement("style");
  css.textContent = ".yc{margin:10px 0 2px;padding:10px 12px 9px;border-radius:12px;background:var(--panel2)}" +
    ".yc-hd{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 9px}.yc-px{font-size:22px;font-weight:800;letter-spacing:-.3px}.yc-hd span{font-size:14px;font-weight:700}.yc-up{color:var(--up,#e66767)}.yc-dn{color:var(--down,#3987e5)}.yc-hd small{font-size:12px;color:var(--sub)}" +
    ".yc-box{position:relative;margin:6px 0 2px}.yc-svg{display:block;width:100%;height:auto;touch-action:pan-y;cursor:crosshair;-webkit-user-select:none;user-select:none}" +
    ".yc-svg .yc-g,.yc-lg i.yc-g{fill:rgba(52,199,89,.17);background:rgba(52,199,89,.30)}.yc-svg .yc-r,.yc-lg i.yc-r{fill:rgba(142,142,160,.13);background:rgba(142,142,160,.30)}" +
    ".yc-ax{font-size:9.5px;fill:var(--sub)}.yc-cur{stroke:var(--text,#fff);stroke-width:1;stroke-dasharray:2 2;opacity:.7}" +
    ".yc-tip{margin:5px 0 0;min-height:19px;font-size:12.5px;line-height:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yc-tip .yc-hint{color:var(--sub);font-size:12px}.yc-tip.on{color:var(--text)}.yc-tip em{font-style:normal;font-weight:700}" +
    ".yc-lg{display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12px;color:var(--sub)}.yc-lg span{white-space:nowrap}.yc-lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}" +
    ".yc-t{font-size:12.5px;margin:6px 0 0;word-break:keep-all;line-height:1.5}.yc-g2{color:#34c759}.yc-r2{color:var(--sub)}.yc-n{font-size:11.5px;color:var(--sub);margin:4px 0 0;word-break:keep-all;line-height:1.45}" +
    "html[data-ui=light] .yc-g2{color:#1e8e3e}html[data-ui=light] .yc-svg .yc-g{fill:rgba(30,142,62,.14)}";
  D.head.appendChild(css);
})();
