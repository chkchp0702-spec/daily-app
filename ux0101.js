/* 🌫 1/1 A1/1-1 「묵은 숫자는 흐려진다」 (사용자 1/1 「네 추천대로」)
   ☎️ 고객 질문 답 중 근거 자료가 판정 기준일(say.json asof)보다 이틀 넘게 묵은 답만 흐리게:
   ① 🏠 「☎️ 오늘 고객이 물을 질문」 줄 → 그 질문 줄 밑에 「🌫 12/24 자료 기준 · 그 뒤 답 다시 안 씀」
   ② 💬 고객이 이렇게 물으면(질문 목록) → 그 답의 결론·미리보기가 흐려지고 숫자에 점선 밑줄 · 답 맨 위 칩(누르면 설명)
      · 📋 복사 단추 옆에 「묵은 답」 꼬리표 · 목록 머리에 「🌫 흐린 답 n개」 한 줄
   묵음 판정 = tools/say_check.py ⑩ 「근거 묵음」 자를 넓힘: 답을 쓴 날(at)이 기준일 전이고, 결론·근거 3개·근거 줄(src)에 적힌 날짜 중
   가장 늦은 날이 기준일 바로 앞 거래일(주말·한국 고정 휴장일 건너뜀)보다 앞이면 답 전체 · 아니면 날짜가 묵은 조각(근거 한 줄·결론)만.
   (say_check 는 근거 줄만 봐서 결론만 새로 고친 답도 묵음으로 잡음 — 예 「코스피 바닥」 결론은 12/30 종가) 답 글·숫자는 바꾸지 않음(색만). 새 자료로 답이 다시 써지면 저절로 또렷해짐.
   끄기: 그 폰만 localStorage.setItem("stale0101_off","1") · 완전히: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py */
(function(){
  var D = document, RM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/";
  var ST = null, LT = 0, tm = 0;
  try { if (localStorage.getItem("stale0101_off") === "1") return; } catch(x) {}
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function gj(u){ return (typeof getJSON === "function" ? getJSON(u, {ttl: 300000}) : fetch(u).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; }); }
  function key(s){ return String(s || "").replace(/[\s·.,!?'"「」()~…]/g, "").slice(0, 14); }
  function ymd(d){ return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  var HOL = {"1-1": 1, "3-1": 1, "5-1": 1, "5-5": 1, "6-6": 1, "8-15": 1, "10-3": 1, "10-9": 1, "12-25": 1, "12-31": 1};   // say_check 가 holidays 패키지 없을 때 쓰는 표와 같음
  function prevTrading(ref){
    var d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
    while (d.getDay() === 0 || d.getDay() === 6 || HOL[(d.getMonth() + 1) + "-" + d.getDate()]) d.setDate(d.getDate() - 1);
    return d;
  }
  /* 근거 줄의 M/D 날짜들 → 가장 늦은 날 (기준일보다 뒤 달이면 지난해) · 「12/31 12:02」의 시각·「1,340원」 같은 숫자는 안 잡힘 */
  function lastSrc(src, ref){
    var re = /(^|[^\d\/])(1[0-2]|[1-9])\/(\d{1,2})(?![\d\/])/g, m, best = null;
    while ((m = re.exec(src))){
      var mo = +m[2], da = +m[3]; if (da < 1 || da > 31) continue;
      var d = new Date(ref.getFullYear() - (mo > ref.getMonth() + 1 ? 1 : 0), mo - 1, da);
      if (d.getMonth() !== mo - 1) continue;
      if (!best || d > best) best = d;
    }
    return best;
  }
  function build(say, qa){
    var asof = say && say.asof; if (!asof || !qa || !qa.items) return null;
    var ref = new Date(+asof.slice(0, 4), +asof.slice(5, 7) - 1, +asof.slice(8, 10)), prev = prevTrading(ref), out = {};
    var Q = window.qaKo ? (function(){ try { return window.qaKo(JSON.parse(JSON.stringify(qa))); } catch(x) { return qa; } })() : qa;
    function md(d){ return d ? (d.getMonth() + 1) + "/" + d.getDate() : ""; }
    function old(d){ return d && d < prev ? md(d) : null; }
    (Q.items || []).forEach(function(it, i){
      var raw = qa.items[i] || it;
      if (String(raw.at || "").slice(0, 10) >= asof) return;   // 기준일 뒤 다시 쓴 답은 봐줌(say_check 와 같음)
      /* 🔧 say_check 는 근거 줄(src)만 봄 → 답 글만 새로 고쳐 쓰고 근거 줄은 옛것인 답(예: 「코스피 바닥」 결론은 12/30 종가)까지 흐려짐
         → 결론·근거 3개·근거 줄 각각의 가장 늦은 날짜를 보고, 가장 새것마저 묵었을 때만 답 전체를 흐림 · 그 밖엔 묵은 조각만 */
      var dA = lastSrc(String(raw.a || ""), ref), dS = lastSrc(String(raw.src || ""), ref);
      var dP = (raw.pts || []).map(function(p){ return lastSrc(String((p && p.k) || "") + " " + String((p && p.t) || ""), ref); });
      var all = [dA, dS].concat(dP).filter(Boolean), L = null;
      all.forEach(function(d){ if (!L || d > L) L = d; });
      var v = {whole: !!(L && L < prev), d: md(L), ref: md(ref), at: String(raw.at || "").slice(5, 10).replace("-", "/"), a: old(dA), pts: dP.map(old)};
      if (!v.whole && !v.a && !v.pts.some(Boolean)) return;
      out[key(it.q)] = v; out[key(raw.q)] = v;
    });
    var n = 0; (Q.items || []).forEach(function(it){ var v = out[key(it.q)]; if (v && v.whole) n++; });
    return {map: out, n: n, t: Date.now()};
  }
  function load(){
    if (ST && Date.now() - ST.t > 1800000) ST = null;   // 30분마다 다시 봄(답이 새로 써지면 또렷해지게)
    if (ST || Date.now() - LT < 120000) return; LT = Date.now();
    Promise.all([gj(RM + "say.json"), gj(RM + "qa.json")]).then(function(r){
      return Promise.all([r[0] && r[0].asof ? r[0] : gj("archive/mb/market/say.json"), r[1] && r[1].items ? r[1] : gj("archive/mb/market/qa.json")]);
    }).then(function(r){ var s = build(r[0], r[1]); if (s){ ST = s; deco(); } }).catch(function(){});
  }
  function css(){
    if (D.getElementById("st0101c")) return;
    var s = D.createElement("style"); s.id = "st0101c";
    s.textContent =
      ".st0101-tag{display:inline-block;margin-top:3px;font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2);letter-spacing:-.1px}" +
      ".pb-qr.st0101 b{opacity:.62}" +
      "details.st0101>summary em,details.st0101 .qa-a,details.st0101 .qa-pts,details.st0101 .qa-act{opacity:.55;filter:saturate(.35)}" +
      "details.st0101 .qa-a{background:color-mix(in srgb,var(--sub,#9aa3b2) 12%,transparent)!important}" +
      ".st0101-n{text-decoration:underline dotted;text-underline-offset:3px;text-decoration-thickness:1.5px}" +
      ".st0101-chip{display:block;width:100%;text-align:left;margin:2px 0 8px;padding:8px 11px;border-radius:10px;border:1px dashed color-mix(in srgb,var(--sub,#9aa3b2) 60%,transparent);background:transparent;color:var(--text,#e8ecf3);font:inherit;font-size:13px;font-weight:700;line-height:1.45;cursor:pointer}" +
      ".st0101-chip small{display:block;font-weight:500;color:var(--sub,#9aa3b2);margin-top:3px;font-size:12px}" +
      ".st0101-cp{font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2)}" +
      ".qa-pts li.st0101-li,.qa-a.st0101-a{opacity:.55;filter:saturate(.35)}" +
      ".st0101-li-t{display:block;font-size:11.5px;font-weight:700;color:var(--sub,#9aa3b2);margin-top:2px}" +
      ".st0101-meta{font-size:12.5px!important;color:var(--sub,#9aa3b2)!important;margin:2px 0 8px!important}";
    D.head.appendChild(s);
  }
  /* 글 속 숫자에 점선 밑줄 (글자는 그대로 · 한 번만) */
  function dotNums(el){
    if (!el || el.dataset.st0101n) return; el.dataset.st0101n = "1";
    var w = D.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), ns = [], t;
    while ((t = w.nextNode())) if (/\d/.test(t.nodeValue)) ns.push(t);
    ns.forEach(function(n){
      var f = D.createDocumentFragment(), s = n.nodeValue, re = /[+\-−]?\d[\d,]*(?:\.\d+)?\s?(?:%p|%|bp|원|달러|배|일|개월|년)?/g, i = 0, m;
      while ((m = re.exec(s))){
        if (s.charAt(m.index - 1) === "/" || s.charAt(m.index + m[0].length) === "/" || /\/$/.test(m[0])) continue;   // 날짜(12/28 · 1/3)는 그대로
        if (m.index > i) f.appendChild(D.createTextNode(s.slice(i, m.index)));
        var sp = D.createElement("span"); sp.className = "st0101-n"; sp.textContent = m[0]; f.appendChild(sp); i = m.index + m[0].length;
      }
      if (i < s.length) f.appendChild(D.createTextNode(s.slice(i)));
      n.parentNode.replaceChild(f, n);
    });
  }
  function deco(){
    if (!ST || Date.now() - ST.t > 1800000){ if (D.querySelector(".pb-qr, details.qa-r")) load(); if (!ST) return; }
    css();
    var M = ST.map;
    D.querySelectorAll(".pb-qr:not([data-st0101])").forEach(function(b){
      b.dataset.st0101 = "1";
      var q = b.querySelector("b"), v = q && M[key(q.textContent)]; if (!v || !v.whole) return;   // 홈 줄에는 답 전체가 묵은 것만
      b.classList.add("st0101");
      var sp = b.querySelector("span") || b;
      var tg = D.createElement("span"); tg.className = "st0101-tag"; tg.textContent = "🌫 " + v.d + " 자료 기준 · 그 뒤 답 다시 안 씀";
      sp.appendChild(tg);
    });
    D.querySelectorAll("details.qa-r:not([data-st0101])").forEach(function(d){
      d.dataset.st0101 = "1";
      var sm = d.querySelector("summary"); if (!sm) return;
      var txt = ""; sm.childNodes.forEach(function(n){ if (n.nodeType === 3) txt += n.nodeValue; });
      var v = M[key(txt)]; if (!v) return;
      /* 묵은 조각만: 근거 3개 중 날짜가 다 묵은 줄 · 결론 글의 날짜가 묵었으면 결론 */
      var lis = d.querySelectorAll(".qa-pts > li");
      (v.pts || []).forEach(function(o, j){
        var li = lis[j]; if (!li || (!o && !v.whole)) return;
        if (o){ li.classList.add("st0101-li"); dotNums(li); var t = D.createElement("small"); t.className = "st0101-li-t"; t.textContent = "🌫 " + o + " 자료"; li.appendChild(t); }
      });
      if (!v.whole){
        var qa0 = d.querySelector(".qa-a"); if (v.a && qa0){ qa0.classList.add("st0101-a"); dotNums(qa0); }
        return;
      }
      d.classList.add("st0101");
      dotNums(d.querySelector(".qa-a")); dotNums(sm.querySelector("em"));
      var body = d.querySelector(".qa-body");
      if (body && !body.querySelector(".st0101-chip")){
        var c = D.createElement("button"); c.type = "button"; c.className = "st0101-chip";
        c.innerHTML = "🌫 이 답은 " + e(v.d) + " 자료 기준 · 그 뒤 답을 다시 안 썼어요<small hidden>결론·근거 3개·근거 줄에 적힌 날짜 중 가장 새것이 " + e(v.d) + " — 판정 기준일(" + e(v.ref) + ") 바로 앞 거래일보다 앞이에요" + (v.at ? " · 답을 쓴 때 " + e(v.at) : "") + ". 흐린 숫자(점선)는 지금 값과 다를 수 있으니 고객에게 읽기 전에 지금 값을 확인하세요. 다음 시황 갱신 때 답이 다시 써지면 저절로 또렷해져요.</small>";
        c.addEventListener("click", function(ev){ ev.stopPropagation(); var s = c.querySelector("small"); if (s) s.hidden = !s.hidden; });
        body.insertBefore(c, body.firstChild);
      }
      var bt = d.querySelector(".qa-btn");
      if (bt && !bt.querySelector(".st0101-cp")){ var k = D.createElement("span"); k.className = "st0101-cp"; k.textContent = "🌫 묵은 답 — 보내기 전 숫자 확인"; bt.appendChild(k); }
    });
    var meta = D.querySelector(".qa-meta");
    if (meta && ST.n && !(meta.nextElementSibling && meta.nextElementSibling.classList.contains("st0101-meta")) && D.querySelector("details.qa-r.st0101")){
      var p = D.createElement("p"); p.className = "st0101-meta";
      p.textContent = "🌫 흐린 답 " + ST.n + "개 = 근거가 판정 기준일보다 이틀 넘게 묵은 답 · 또렷한 답은 그대로 읽어도 되는 답";
      meta.parentNode.insertBefore(p, meta.nextSibling);
    }
  }
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; deco(); }, 180); }).observe(D.documentElement, {childList: true, subtree: true});
  setTimeout(deco, 1500);
})();
