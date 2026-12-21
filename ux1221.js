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
