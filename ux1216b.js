/* ⚡ 12/16 A12/16-2 「누르자마자 0.3초 — 지난번 화면이 먼저 뜨고, 숫자만 착착 갈아끼움」 (사용자 12/16 「네 추천대로」)
   짝: index.html <main> 바로 밑 인라인 <script>(자료 한 번만 받기 · 무거운 자료 잠깐 뒤로 · 그림자 화면 먼저 띄우기)
   이 파일이 하는 일
   ① 저장: 🏠 오늘 칸이 다 그려지고 조용해지면(+ 앱을 떠날 때) 화면 위쪽 3장 분량을 이 휴대폰 localStorage("snap1216")에 적음
      · 그 화면에 쓰인 CSS 규칙만 골라(그림자 안에서 똑같이 보이게) 함께 적음 · 고객 이름 같은 입력값은 안 적음(HTML 글자만)
   ② 교체: 진짜 화면에 한 문장 카드(.say-head)와 🧾 주문서(.pb3)가 생기고 0.4초 조용하면 → 그림자를 걷고 진짜 화면을 보여 줌
      · 그림자와 진짜 화면에서 같은 자리 숫자가 달라진 곳만 노랗게 1.2초 반짝(보이는 화면 안 · 30곳 넘으면 날이 바뀐 것이라 반짝 생략)
   ③ getJSONdrop(새 자료 받기)을 부르면 ①번 「한 번만 받기」 저장도 같이 비움
   새 판정·새 숫자 없음 · 서버에 아무것도 안 올림. 끄기: index.html 📦list 에서 이 줄 빼기(인라인 쪽은 20초 안전장치로 혼자 걷힘). */
(function(){
  var W = window, D = document, KEY = "snap1216", MAXH = 3, CSSAGE = 10 * 60000;
  var cssCache = null, cssAt = 0, lastSave = 0, quietT = null, mo = null;

  if (W.getJSONdrop && !W.getJSONdrop.__g){ var od = W.getJSONdrop; W.getJSONdrop = function(){ try { if (W.__g1216clr) __g1216clr(); } catch(e) {} return od.apply(this, arguments); }; W.getJSONdrop.__g = 1; }

  function main(){ return D.getElementById("main"); }
  function onToday(){ var a = D.documentElement; return (a.getAttribute("data-hp") || "today") === "today" && (!a.getAttribute("data-tab") || a.getAttribute("data-tab") === "home"); }
  function ready(m){ return !!(m && m.querySelector(".say-head") && m.querySelector(".pb3")); }

  /* ---------- ① 저장 ---------- */
  function pick(m){   // 화면 위쪽 MAXH 장 안에 보이는 칸만 내용째, 나머지는 빈 껍데기(nth-child 규칙이 그대로 맞게)
    var top = m.getBoundingClientRect().top, lim = W.innerHeight * MAXH, keep = [], out = [];
    [].forEach.call(m.children, function(c){
      var r = c.getBoundingClientRect(), vis = r.height > 0 && r.top - top < lim;
      if (vis && c.tagName !== "SCRIPT" && c.id !== "ghost1216"){ keep.push(c); out.push(c.outerHTML.replace(/<script[\s\S]*?<\/script>/gi, "")); }
      else out.push("<" + c.tagName.toLowerCase() + (c.className && typeof c.className === "string" ? ' class="' + c.className.replace(/"/g, "") + '"' : "") + ' style="display:none"></' + c.tagName.toLowerCase() + ">");
    });
    return {keep: keep, html: out.join("")};
  }
  function strip(sel){ return sel.replace(/::?(before|after|placeholder|selection|marker|first-line|first-letter|backdrop|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g, "").replace(/:(hover|active|focus-visible|focus-within|focus|visited|link)\b/g, "").replace(/(^|,)\s*(?=,|$)/g, "$1*"); }
  function rw(sel){
    return sel.replace(/:root\b/g, ":host")
      .replace(/(^|[\s,>+~(])html((?:\[[^\]]*\]|\.[\w-]+|:not\([^)]*\))*)(?![\w-])/g, function(_, p, a){ return p + (a ? ":host(" + a + ")" : ":host"); })
      .replace(/(^|[\s,>+~(])body(?![\w-])/g, "$1#gwrap");
  }
  function collectCSS(m, keep){
    var acc = [];
    function hit(sel){
      var s = strip(sel); if (!s.trim()) return true;
      try { if (m.matches(s)) return true; for (var i = 0; i < keep.length; i++) if (keep[i].matches(s) || keep[i].querySelector(s)) return true; return false; }
      catch(e) { return true; }
    }
    function walk(rules, out){
      for (var i = 0; i < rules.length; i++){
        var r = rules[i];
        if (r.type === 1){ if (hit(r.selectorText)){ var t = r.cssText, b = t.indexOf("{"); out.push(rw(t.slice(0, b)) + t.slice(b)); } }
        else if (r.type === 4 || r.type === 12){ var inner = []; try { walk(r.cssRules, inner); } catch(e) {} if (inner.length) out.push((r.type === 4 ? "@media " + r.conditionText : "@supports " + r.conditionText) + "{" + inner.join("") + "}"); }
        else if (r.type === 7) out.push(r.cssText);
      }
    }
    [].forEach.call(D.styleSheets, function(sh){
      var o = sh.ownerNode; if (o && (o.id === "g1216d")) return;
      var rs; try { rs = sh.cssRules; } catch(e) { return; } if (!rs) return;
      try { walk(rs, acc); } catch(e) {}
    });
    return acc.join("\n");
  }
  function save(force){
    try {
      if (W.__g1216 && !W.__g1216.done) return;          // 그림자가 떠 있는 동안엔 안 적음
      if (W.__safe) return;                              // 🛟 12/17 안전 모드(지난번 보던 중 꺼짐 · early.js) 동안엔 그림자 화면을 안 적음
      var m = main(); if (!m || !onToday() || !ready(m)) return;
      var pb = m.querySelector(".pb3"); if (!pb || pb.getBoundingClientRect().height < 40) return;   // 주문서가 자리 잡기 전(그리는 중간)은 안 적음
      if (!force && Date.now() - lastSave < 90000) return;
      var P = pick(m); if (!P.keep.length || P.html.length > 400000) return;
      if (!cssCache || Date.now() - cssAt > CSSAGE) { cssCache = collectCSS(m, P.keep); cssAt = Date.now(); }
      var ha = [].map.call(D.documentElement.attributes, function(a){ return [a.name, a.value]; }).filter(function(a){ return a[0] !== "style" && a[0] !== "lang"; });
      var lk = D.querySelector('link[href^="plus.css"]');
      var ma = [].map.call(m.attributes, function(a){ return [a.name, a.value]; }).filter(function(a){ return a[0] !== "id"; });
      var s = {t: Date.now(), pc: lk ? lk.getAttribute("href") : "", ha: ha, ma: ma, h: P.html, css: cssCache};
      try { localStorage.setItem(KEY, JSON.stringify(s)); }
      catch(e){ try { localStorage.removeItem(KEY); } catch(x) {} }   // 자리가 없으면 그림자는 포기(다른 저장을 밀어내지 않음)
      lastSave = Date.now();
    } catch(e) {}
  }
  function watchQuiet(){
    var m = main(); if (!m || mo) return;
    try { mo = new MutationObserver(function(){ clearTimeout(quietT); quietT = setTimeout(function(){ save(false); }, 2500); }); mo.observe(m, {childList: true, subtree: true, characterData: true}); } catch(e) {}
  }
  D.addEventListener("visibilitychange", function(){ if (D.hidden) save(true); });
  W.addEventListener("pagehide", function(){ save(true); });

  /* ---------- ② 교체 + 반짝 ---------- */
  function cls(el){ return el && typeof el.className === "string" ? (el.className.split(" ")[0] || "") : ""; }
  function leaves(root){   // 자리 이름 = 가장 가까운 id 칸 | 부모 칸 이름 | 자기 태그.칸 이름 | 같은 이름 중 몇 번째(보이는 것만 셈)
    var out = {}, list = root.querySelectorAll("*"), cnt = {};
    for (var i = 0; i < list.length && i < 8000; i++){
      var el = list[i]; if (el.children.length || (el.classList && el.classList.contains("ez-term"))) continue;   // 쉬운 말 밑줄(ez-term)은 늦게 붙어서 셈에서 뺌
      var t = (el.textContent || "").replace(/\s+/g, " ").trim(); if (!t || t.length > 48 || !/\d/.test(t)) continue;
      if (!el.getClientRects().length) continue;
      var p = el.parentElement, id = ""; while (p && p !== root){ if (p.id){ id = p.id; break; } p = p.parentElement; }
      var k = id + "|" + cls(el.parentElement) + "|" + el.tagName + "." + cls(el);
      cnt[k] = (cnt[k] || 0) + 1; out[k + "#" + cnt[k]] = {el: el, t: t};
    }
    return out;
  }
  function shape(t){ return t.replace(/[0-9.,%+\-−~·:]/g, "").replace(/\s+/g, ""); }
  function swap(){
    var g = W.__g1216; if (!g || g.done) return;
    var m = main(), gm = g.sh && g.sh.getElementById("main"), y = W.scrollY, fl = [];
    try {
      var a = gm ? leaves(gm) : {};
      if (W.__g1216off) __g1216off();
      var b = leaves(m), vh = W.innerHeight;
      Object.keys(b).forEach(function(k){
        if (!a[k] || a[k].t === b[k].t) return;
        if (shape(a[k].t) !== shape(b[k].t)) return;   // 숫자만 다르고 글은 같은 자리만(다른 카드가 그 자리에 온 것은 반짝 안 함)
        var r = b[k].el.getBoundingClientRect(); if (r.height === 0 || r.bottom < 0 || r.top > vh * 1.5) return;
        fl.push(b[k].el);
      });
      if (fl.length && fl.length <= 30) fl.forEach(function(el){ el.classList.remove("g1216f"); void el.offsetWidth; el.classList.add("g1216f"); setTimeout(function(){ el.classList.remove("g1216f"); }, 1400); });
      if (Math.abs(W.scrollY - y) > 2) W.scrollTo(0, y);
      W.__g1216n.dk = [Object.keys(a).length, Object.keys(b).length, Object.keys(b).filter(function(k){ return a[k]; }).length];
      W.__g1216n.flash = fl.length; W.__g1216n.swapMs = Date.now() - g.t0;
      try { if (qmo) qmo.disconnect(); } catch(e) {}
    } catch(e) { if (W.__g1216off) __g1216off(); }
  }
  var t0 = Date.now(), rq = 0, qt = null, qmo = null;
  (function wait(){
    var m = main(), g = W.__g1216;
    if (ready(m)){
      W.__g1216ready = 1;
      watchQuiet();
      if (g && !g.done){
        /* 진짜 화면이 「다 됐다」 = 주문서가 실제로 보이고 · 받는 중인 자료가 없고 0.5초 조용 (또는 1.5초 조용) · 늦어도 10초 */
        if (!qmo){ var lastMut = Date.now(), t1 = Date.now();
          qmo = new MutationObserver(function(){ lastMut = Date.now(); }); qmo.observe(m, {childList: true, subtree: true, characterData: true});
          var pt = null, ps = 0, gk = null, vh = W.innerHeight;
          try { var gm0 = g.sh.getElementById("main"), L0 = leaves(gm0); gk = Object.keys(L0).filter(function(k){ var r0 = L0[k].el.getBoundingClientRect(); return r0.top < vh && r0.bottom > 0; }); } catch(e) { gk = null; }
          (function chk(){ var gg = W.__g1216; if (!gg || gg.done) return;
            /* 첫 화면 몫만 보면 됨: ① 주문서가 첫 화면 안에 자리 잡고(높이 40 넘음) 0.2초 안 움직임
               ② 그림자 첫 화면의 숫자 자리 60% 이상이 진짜 화면 첫 화면에도 있음(그리는 중간 모양으로 바뀌는 것 막기)
               — 날이 바뀌어 모양이 달라졌으면 ①만 0.8초 버티면 교체 · 늦어도 10초 */
            var pb = m.querySelector(".pb3"), r = pb && pb.getBoundingClientRect(), top = r && r.height > 40 && r.top < vh ? Math.round(r.top) : null;
            if (top !== null && top === pt) ps++; else ps = 0; pt = top;
            var like = true;
            if (ps >= 2 && ps < 8 && gk && gk.length >= 5){ var L1 = leaves(m), hit = 0;
              gk.forEach(function(k){ var x = L1[k]; if (x){ var r1 = x.el.getBoundingClientRect(); if (r1.top < vh * 1.2 && r1.bottom > 0) hit++; } });
              like = hit >= gk.length * 0.6; W.__g1216n.lk = [hit, gk.length]; }
            if ((ps >= 2 && like) || ps >= 8 || Date.now() - t1 > 4000) return swap();   // ⚡ 12/17 늦어도 10→4초
            setTimeout(chk, 100); })(); }
        return;
      }
      setTimeout(function(){ save(true); }, 3000);
      return;
    }
    if (g && !g.done && !onToday()){ if (W.__g1216off) __g1216off(); }
    if (Date.now() - t0 < 25000) setTimeout(wait, 120);
  })();
  /* 그림자를 걷은 뒤 첫 저장(3초 조용 · 그 뒤엔 바뀔 때마다 90초에 한 번 · 앱을 떠날 때 한 번) */
  var iv = setInterval(function(){ var g = W.__g1216; if (g && !g.done) return; if (W.__g1216ready){ clearInterval(iv); setTimeout(function(){ save(true); }, 3000); } }, 500);
  /* 🏠 이 아닌 탭에서 열었다가 나중에 🏠 로 오면 그때 저장 시작 */
  setInterval(function(){ if (!mo && ready(main()) && onToday()){ W.__g1216ready = 1; watchQuiet(); save(false); } }, 5000);
})();
