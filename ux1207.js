/* 👯 12/7 A12/7-1 「같은 기초자산 형제 — 이자가 왜 다를까」 (사용자 12/7 「진행해」)
   🛍 상품 → 🎯 ELS → 🟢 청약 중 맨 위 카드. 기초자산이 똑같은 청약 중 상품끼리 묶고(예: 삼성전자·SK하이닉스 9개),
   두 개를 고르면 「이자 차이」 옆에 과거 재생(2006~ 매 거래일 가입)으로 무엇이 달라졌는지를 조건 하나씩 바꿔 가며 보여 줌:
     A 그대로 → ① 낙인(KI)만 B 로 → ② 상환 조건·주기까지 B 로(= B).
   이자(쿠폰)는 시장이 정한 값이라 쪼개지 않음 — 쪼개는 건 「과거에 달라진 결과」(손실로 끝 · 1년 안에 끝).
   엔진 = els_design.js(🎛 설계기)와 같은 replay (window.__elsDz.replayFor). 리자드·월지급·달러청약은 재생에 안 넣고 표시만.
   📨 두 개 비교를 1080px 그림 한 장으로 → onepage.js 준비 창(카톡·문자 / 사진 저장).
   원칙: 과거 계산 · 미래 보장 아님 · 사라는 말 없음. 끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var SEL = {fam: null, pick: []}, CACHE = {}, BUSY = 0;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  var LAB = {"KOSPI200": "코스피200", "S&P500": "S&P500", "EUROSTOXX50": "유로스탁스50", "NIKKEI225": "니케이225", "HSCEI": "항셍중국(H)", "NASDAQ100": "나스닥100", "어플라이드머티어리얼즈": "어플라이드"};
  function lab(n){ return LAB[n] || n; }
  function md(d){ return d ? String(d).slice(5).replace("-", "/") : ""; }

  /* 조건 읽기 — desc 「75-75(L50)-75-75-70-65, KI 35, 원화, 리자드 조건」 · 「<달러청약 상품> 85-…」 · 「90-…-65(월지급배리어:60), KI 45」 */
  function terms(x){
    var d = String(x.desc || ""), usd = /달러/.test(d), liz = /\(L\d+\)|리자드/.test(d);
    var s = d.replace(/<[^>]*>/g, " ").replace(/\([^)]*\)/g, ""), m = s.match(/(\d{2,3}(?:\s*-\s*\d{2,3})+)/);
    if (!m) return null;
    var br = m[1].split("-").map(function(v){ return +v.trim(); });
    var km = d.match(/KI\s*(\d{2,3})/), ki = km ? +km[1] : null;
    var cm = String(x.cyc || "").match(/(\d+)\s*개월/), cyc = cm ? +cm[1] : (/1년|12개월/.test(x.cyc || "") ? 12 : 6);
    return {br: br, ki: ki, cyc: cyc, usd: usd, liz: liz, mon: !!x.monthly};
  }
  function fams(){
    var API = window.__elsApi; if (!API) return null;
    var D = API.D(), R = API.rep(); if (!D || !R || !R.by_id) return null;
    var F = {};
    (D.els || []).forEach(function(x){
      if ((x.pp || 0) >= 100 || x.cpn == null) return;
      var k = R.by_id[x.isin], t = terms(x); if (!k || !t) return;
      var ua = k.split("|")[0]; (F[ua] = F[ua] || []).push({x: x, t: t, ua: ua.split("+")});
    });
    return Object.keys(F).filter(function(k){ return F[k].length >= 2; }).map(function(k){
      var L = F[k].sort(function(a, b){ return a.x.cpn - b.x.cpn; });
      return {key: k, ua: L[0].ua, L: L, lo: L[0].x.cpn, hi: L[L.length - 1].x.cpn};
    }).sort(function(a, b){ return b.L.length - a.L.length || (b.hi - b.lo) - (a.hi - a.lo); });
  }
  function cond(t){ return t.br.join("-") + (t.ki != null ? " · KI " + t.ki : " · 노낙인") + " · " + (t.cyc === 12 ? "1년" : t.cyc + "개월") + "마다"; }
  function flags(t){ var f = []; if (t.liz) f.push("리자드"); if (t.mon) f.push("월지급"); if (t.usd) f.push("달러청약"); return f; }

  function run(ua, br, cyc, ki){
    var key = ua.join("+") + "|" + br.join("-") + "|" + cyc + "|" + ki;
    if (CACHE[key]) return CACHE[key];
    var Z = window.__elsDz;
    CACHE[key] = Z && Z.replayFor ? Z.replayFor(ua, br, cyc, ki).catch(function(){ return null; }) : Promise.resolve(null);
    return CACHE[key];
  }

  /* ── 그리기 ── */
  function rowHtml(it, i){
    var on = SEL.pick.indexOf(i), t = it.t, fl = flags(t);
    return '<div role="button" tabindex="0" class="sb-r' + (on >= 0 ? " on" : "") + '" data-sbi="' + i + '"><span class="sb-tag">' + (on >= 0 ? (pair()[0] === i ? "A" : "B") : "") + '</span>' +
      '<span class="sb-c"><b>연 ' + (+it.x.cpn).toFixed(2) + '%</b>' + (fl.length ? ' <small class="sb-f">' + fl.join("·") + '</small>' : '') +
      '<small>' + e(cond(t)) + ' · 마감 ' + e(md(it.x.e)) + '</small></span></div>';
  }
  function pair(){ var F = cur(); if (!F) return []; var p = SEL.pick.slice(0, 2).sort(function(a, b){ return F.L[a].x.cpn - F.L[b].x.cpn || a - b; }); return p; }
  function cur(){ var A = fams() || []; for (var i = 0; i < A.length; i++) if (A[i].key === SEL.fam) return A[i]; return A[0] || null; }
  function pct(v){ return v == null ? "–" : (v < 0.5 && v > 0 ? "1% 미만" : v.toFixed(v < 10 && v % 1 ? 1 : 0) + "%"); }
  function dlt(v){ if (v == null) return ""; if (Math.abs(v) < 0.05) return "0"; return (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1); }

  function shell(){
    var A = fams();
    if (!A) return '<div class="loading">형제 상품 묶는 중…</div>';
    if (!A.length) return '<p class="note" style="margin:0">지금 청약 중인 원금 비보장 ELS 중 기초자산이 똑같은 상품이 2개 넘는 묶음이 없어요.</p>';
    if (!SEL.fam || !A.some(function(f){ return f.key === SEL.fam; })){ SEL.fam = A[0].key; SEL.pick = [0, A[0].L.length - 1]; }
    var F = cur();
    return '<div class="sb-fs">' + A.map(function(f){ return '<button type="button" class="sb-fc' + (f.key === F.key ? " on" : "") + '" data-sbf="' + e(f.key) + '">' + e(f.ua.map(lab).join("·")) + ' <b>' + f.L.length + '</b><small>' + f.lo.toFixed(1) + '~' + f.hi.toFixed(1) + '%</small></button>'; }).join("") + '</div>' +
      '<p class="sb-h">두 개를 눌러 고르세요 · 이자 낮은 쪽이 <b>A</b>, 높은 쪽이 <b>B</b></p>' +
      '<div class="sb-l">' + F.L.map(rowHtml).join("") + '</div><div id="sbcmp" class="sb-cmp"></div>';
  }
  function cmp(){
    var box = document.getElementById("sbcmp"); if (!box) return;
    var F = cur(), p = pair();
    if (!F || p.length < 2){ box.innerHTML = '<p class="note" style="margin:0">하나 더 고르면 비교가 나와요.</p>'; return; }
    var A = F.L[p[0]], B = F.L[p[1]], dc = B.x.cpn - A.x.cpn, ta = A.t, tb = B.t;
    var same = ta.br.join("-") === tb.br.join("-") && ta.ki === tb.ki && ta.cyc === tb.cyc;
    var head = '<div class="sb-top"><span>A <b>연 ' + A.x.cpn.toFixed(2) + '%</b></span><span class="sb-ar">→</span><span>B <b>연 ' + B.x.cpn.toFixed(2) + '%</b></span><span class="sb-dc">이자 <b>' + (dc >= 0 ? "+" : "−") + Math.abs(dc).toFixed(2) + '%p</b></span></div>';
    var my = ++BUSY;
    box.innerHTML = head + '<div class="loading">2006년부터 매 거래일 가입한 셈으로 세 번 다시 계산 중…</div>';
    var s0 = run(A.ua, ta.br, ta.cyc, ta.ki), s1 = run(A.ua, ta.br, ta.cyc, tb.ki), s2 = run(A.ua, tb.br, tb.cyc, tb.ki);
    Promise.all([s0, s1, s2]).then(function(R){
      if (my !== BUSY) return;
      if (R.some(function(r){ return !r; })){ box.innerHTML = head + '<p class="note" style="margin:6px 0 0">이 기초자산은 과거 일봉이 모자라 다시 계산할 수 없어요.</p>'; return; }
      var X = {A: A, B: B, dc: dc, R: R, same: same, ua: A.ua};
      box.__x = X;
      box.innerHTML = head + body(X);
      var b = box.querySelector(".sb-send"); if (b) b.onclick = function(ev){ ev.stopPropagation(); send(X, b); };
    });
  }
  function m3(st){ var i = Math.max(0, Math.round(12 / (st.cyc || 6)) - 1); return {f: st.k[Math.min(i, st.k.length - 1)], loss: st.loss || 0, ki: st.ki_touch}; }   // 「1년 안에 끝」 — 3·6·12개월 주기 모두 같은 잣대
  function body(X){
    var a = m3(X.R[0]), k = m3(X.R[1]), b = m3(X.R[2]), ta = X.A.t, tb = X.B.t;
    var rows = [["A 그대로", cond(ta), a], ["① 낙인만 B 로", ta.ki === tb.ki ? "KI 같음 · 바뀐 것 없음" : "KI " + (ta.ki == null ? "없음" : ta.ki) + " → " + (tb.ki == null ? "없음" : tb.ki), k], ["② 상환 조건까지 B 로 (= B)", ta.br.join("-") === tb.br.join("-") && ta.cyc === tb.cyc ? "상환 조건 같음" : tb.br.join("-") + (ta.cyc !== tb.cyc ? " · " + tb.cyc + "개월마다" : ""), b]];
    var tbl = '<table class="sb-t"><tr><th></th><th>1년 안에<br>끝</th><th>손실로<br>끝</th></tr>' + rows.map(function(r){
      return '<tr><td><b>' + e(r[0]) + '</b><small>' + e(r[1]) + '</small></td><td>' + pct(r[2].f) + '</td><td>' + pct(r[2].loss) + '</td></tr>'; }).join("") + '</table>';
    var dl = [b.loss - a.loss, k.loss - a.loss, b.loss - k.loss], df = [b.f - a.f, k.f - a.f, b.f - k.f];
    var bar = function(name, tot, p1, p2, bad){
      var sc = Math.max(Math.abs(p1) + Math.abs(p2), 0.1), w1 = Math.abs(p1) / sc * 100, w2 = Math.abs(p2) / sc * 100;
      return '<div class="sb-b"><div class="sb-bh"><span>' + name + '</span><b class="' + (Math.abs(tot) < 0.05 ? "" : (tot > 0) === bad ? "dn" : "up") + '">' + dlt(tot) + '%p</b></div>' +
        (Math.abs(p1) + Math.abs(p2) < 0.05 ? '<div class="sb-bz">과거엔 차이 없음</div>' :
        '<div class="sb-bb"><i class="k" style="width:' + w1 + '%"></i><i class="c" style="width:' + w2 + '%"></i></div><div class="sb-bl"><span><i class="k"></i>낙인 몫 ' + dlt(p1) + '</span><span><i class="c"></i>상환 조건 몫 ' + dlt(p2) + '</span></div>') + '</div>'; };
    var big = Math.abs(dl[0]) < 0.5 && Math.abs(df[0]) < 0.5;
    var line = X.same ? '두 상품의 조건(상환·KI·주기)이 똑같아요. 이자 차이 ' + Math.abs(X.dc).toFixed(2) + '%p 는 조건이 아닌 곳(발행 날짜·달러청약·월지급 등)에서 나와요.' :
      big ? '과거 20년 재생에선 두 상품 결과가 거의 같았어요(손실로 끝 ' + dlt(dl[0]) + '%p · 1년 안에 끝 ' + dlt(df[0]) + '%p). 이자 ' + Math.abs(X.dc).toFixed(2) + '%p 차이는 과거 재생에 안 잡히는 것(앞으로의 흔들림 예상·더 깊은 폭락 가능성·발행 조건)에서 와요.' :
      '이자 ' + Math.abs(X.dc).toFixed(2) + '%p 를 더 주는 B 는 과거에 손실로 끝난 비율이 ' + dlt(dl[0]) + '%p, 1년 안에 끝난 비율이 ' + dlt(df[0]) + '%p 달랐어요. 더 큰 몫은 「' + (Math.abs(dl[1]) + Math.abs(df[1]) >= Math.abs(dl[2]) + Math.abs(df[2]) ? "낙인" : "상환 조건") + '」.';
    var fl = flags(ta).concat(flags(tb)).filter(function(v, i, s){ return s.indexOf(v) === i; });
    return '<div class="sb-line">' + e(line) + '</div>' + bar("손실로 끝", dl[0], dl[1], dl[2], true) + bar("1년 안에 끝", df[0], df[1], df[2], false) + tbl +
      '<p class="note" style="margin:6px 0 0">' + e(X.R[0].from) + '~' + e(X.R[0].to) + ' 매 거래일 가입 ' + X.R[0].n.toLocaleString() + '번을 조건 하나씩 바꿔 다시 계산(낙인 먼저 → 상환 조건). 이자는 시장이 정한 값이라 쪼개지 않았어요.' + (fl.length ? ' ' + fl.join("·") + ' 조건은 재생에 안 넣었어요.' : '') + ' 과거 계산이고 미래 보장이 아니며, 가입하라는 뜻이 아니에요.</p>' +
      '<button type="button" class="sb-send">📨 이 두 개 비교 한 장</button>';
  }

  /* ── 📨 그림 한 장 (1080px) ── */
  function send(X, btn){
    var W = 1080, P = 64, c = document.createElement("canvas"), g = c.getContext("2d");
    var a = m3(X.R[0]), k = m3(X.R[1]), b = m3(X.R[2]);
    c.width = W; c.height = 1500;
    var F = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
    g.fillStyle = "#0f1420"; g.fillRect(0, 0, W, c.height);
    var y = P + 10;
    function tx(s, size, col, x, wt, al){ g.font = (wt || 400) + " " + size + "px " + F; g.fillStyle = col; g.textAlign = al || "left"; g.fillText(s, x == null ? P : x, y); }
    function wrap(s, size, col, lh){ g.font = "400 " + size + "px " + F; var line = "", out = []; String(s).split("").forEach(function(ch){ var t = line + ch; if (g.measureText(t).width > W - P * 2){ out.push(line); line = ch; } else line = t; }); if (line) out.push(line); out.forEach(function(l){ tx(l, size, col); y += lh; }); }
    tx("같은 기초자산 ELS 두 개 — 이자는 왜 다를까", 44, "#ffffff", null, 800); y += 56;
    tx(X.ua.map(lab).join(" · ") + " · 청약 중", 30, "#9aa4b2"); y += 70;
    [["A", X.A], ["B", X.B]].forEach(function(r){
      g.fillStyle = "#1a2232"; g.fillRect(P, y - 44, W - P * 2, 112);
      tx(r[0], 40, r[0] === "A" ? "#8ab4f8" : "#f4a261", P + 24, 800); tx("연 " + r[1].x.cpn.toFixed(2) + "%", 40, "#ffffff", P + 90, 800);
      tx("마감 " + md(r[1].x.e), 28, "#9aa4b2", W - P - 24, 400, "right");
      y += 46; tx(cond(r[1].t) + (flags(r[1].t).length ? " · " + flags(r[1].t).join("·") : ""), 28, "#c9d1d9", P + 90); y += 92;
    });
    y += 6; tx("이자 차이 " + (X.dc >= 0 ? "+" : "−") + Math.abs(X.dc).toFixed(2) + "%p — 과거엔 무엇이 달랐나", 34, "#ffffff", null, 700); y += 58;
    var cols = [P, 640, 880], hd = ["", "1년 안에 끝", "손실로 끝"];
    hd.forEach(function(h, i){ if (i) tx(h, 26, "#9aa4b2", cols[i], 400, "center"); }); y += 50;
    [["A 그대로", a], ["① 낙인만 B 로", k], ["② 상환 조건까지 (= B)", b]].forEach(function(r){
      g.strokeStyle = "#2a3446"; g.beginPath(); g.moveTo(P, y - 38); g.lineTo(W - P, y - 38); g.stroke();
      tx(r[0], 30, "#ffffff", P, 700); tx(pct(r[1].f), 32, "#ffffff", cols[1], 700, "center"); tx(pct(r[1].loss), 32, "#ff6b6b", cols[2], 700, "center"); y += 66;
    });
    y += 20;
    var line = (document.querySelector("#sbcmp .sb-line") || {}).textContent || "";
    g.fillStyle = "#1a2232"; var y0 = y - 40, hh = 0;
    var save = y; wrap(line, 30, "rgba(0,0,0,0)", 44); hh = y - save; y = save;
    g.fillStyle = "#1a2232"; g.fillRect(P, y0, W - P * 2, hh + 36); y += 4; var P0 = P; P = P + 24; wrap(line, 30, "#e6edf3", 44); P = P0; y += 40;
    wrap(X.R[0].from + "~" + X.R[0].to + " 매 거래일 가입 " + X.R[0].n.toLocaleString() + "번을 조건 하나씩 바꿔 다시 계산한 과거 값이에요. 이자는 시장이 정한 값이라 쪼개지 않았어요. 미래를 보장하지 않으며 가입을 권하는 자료가 아니에요. 실제 조건은 투자설명서를 확인하세요.", 24, "#9aa4b2", 36);
    y += 20; tx("CH Investing · " + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), 24, "#6e7681");
    var H = Math.min(c.height, y + 40), out = document.createElement("canvas"); out.width = W; out.height = H; out.getContext("2d").drawImage(c, 0, 0);
    var old = btn.textContent; btn.textContent = "그림 만드는 중…";
    out.toBlob(function(bl){
      btn.textContent = old;
      if (!bl) return;
      var f = new File([bl], "ELS_형제비교_" + new Date().toISOString().slice(0, 10) + ".png", {type: "image/png"});
      if (window.__onepage && window.__onepage.ready) window.__onepage.ready([f], "ELS 두 개 비교");
      else { var u = URL.createObjectURL(bl), a2 = document.createElement("a"); a2.href = u; a2.download = f.name; a2.click(); }
    }, "image/png");
  }

  /* ── 붙이기: 🟢 청약 중 몸통(#pdbody) 맨 위 ── */
  function onOpen(){ var s = document.getElementById("pdseg"); if (!s) return false; var on = s.querySelector("button.on"); return on && on.getAttribute("data-k") === "open"; }
  function paint(){
    var card = document.getElementById("sbcard"); if (!card) return;
    card.querySelector(".sb-in").innerHTML = shell();
    bind(card); cmp();
  }
  function bind(card){
    [].forEach.call(card.querySelectorAll("[data-sbf]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var k = b.getAttribute("data-sbf"); if (k === SEL.fam) return; SEL.fam = k; var F = cur(); SEL.pick = [0, F.L.length - 1]; paint(); }; });
    [].forEach.call(card.querySelectorAll("[data-sbi]"), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var i = +b.getAttribute("data-sbi"), j = SEL.pick.indexOf(i);
      if (j >= 0){ if (SEL.pick.length > 1) SEL.pick.splice(j, 1); } else { SEL.pick.push(i); if (SEL.pick.length > 2) SEL.pick.shift(); }
      var F = cur(); card.querySelector(".sb-l").innerHTML = F.L.map(rowHtml).join(""); bind(card); cmp(); }; });
  }
  var T = 0;
  function tick(){
    return;   /* ✂️ 12/28 비우기 — 👯 같은 기초자산 형제 칸 뺌 */
    clearTimeout(T); T = setTimeout(function(){
      var pb = document.getElementById("pdbody"); if (!pb || !onOpen()) return;
      if (document.getElementById("sbcard")) return;
      if (!/원금 비보장/.test(pb.textContent || "")) return;
      var API = window.__elsApi; if (API && !API.rep()) { API.load().then(tick); }
      var s = document.createElement("section"); s.className = "card no-clp"; s.id = "sbcard"; s.setAttribute("data-xc", "1"); s.setAttribute("data-cz", "done");
      s.innerHTML = '<h3>👯 같은 기초자산 형제 — 이자가 왜 다를까 <span class="mut">청약 중 · 기초자산이 똑같은 상품끼리</span></h3><div class="sb-in"></div>';
      pb.insertBefore(s, pb.firstChild);
      paint();
      if (!fams()) setTimeout(function(){ if (document.getElementById("sbcard")) paint(); }, 1500);
    }, 120);
  }
  new MutationObserver(tick).observe(document.documentElement, {childList: true, subtree: true});

  var css = document.createElement("style");
  css.textContent =
    "#sbcard h3 .mut{font-weight:400;font-size:12.5px}" +
    ".sb-fs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}.sb-fs::-webkit-scrollbar{display:none}" +
    ".sb-fc{flex:none;border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:999px;padding:6px 11px;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}" +
    ".sb-fc b{margin-left:2px}.sb-fc small{margin-left:5px;color:var(--sub);font-size:12px}.sb-fc.on{background:#f4a261;color:#111;border-color:transparent}.sb-fc.on small{color:#333}" +
    ".sb-h{margin:6px 0 4px;font-size:12.5px;color:var(--sub)}" +
    ".sb-l{display:flex;flex-direction:column;gap:4px;max-height:300px;overflow-y:auto}" +
    ".sb-r{flex:none;height:auto;display:flex;align-items:center;gap:8px;text-align:left;border:1px solid var(--line);background:transparent;color:var(--text);border-radius:10px;padding:7px 9px;font:inherit;cursor:pointer}" +
    ".sb-r.on{border-color:#f4a261;background:rgba(244,162,97,.08)}" +
    ".sb-tag{flex:none;width:22px;height:22px;border-radius:50%;border:1px solid var(--line);font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}" +
    ".sb-r.on .sb-tag{background:#f4a261;color:#111;border-color:transparent}" +
    ".sb-c{display:flex;flex-direction:column;min-width:0}.sb-c b{font-size:14px}.sb-c small{font-size:12.5px;color:var(--sub);overflow-wrap:anywhere}.sb-c .sb-f{display:inline;color:#f4a261;font-size:12px}" +
    ".sb-cmp{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}" +
    ".sb-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;font-size:14px}.sb-ar{color:var(--sub)}.sb-dc{margin-left:auto}.sb-dc b{color:#f4a261}" +
    ".sb-line{margin:8px 0;font-size:13.5px;line-height:1.5;background:var(--panel2);border-radius:10px;padding:8px 10px}" +
    ".sb-b{margin:8px 0}.sb-bh{display:flex;justify-content:space-between;font-size:13px}.sb-bz{font-size:12.5px;color:var(--sub);margin-top:2px}" +
    ".sb-bb{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--panel2);margin-top:4px}.sb-bb i{display:block;height:100%}" +
    ".sb-bb i.k,.sb-bl i.k{background:#8ab4f8}.sb-bb i.c,.sb-bl i.c{background:#f4a261}" +
    ".sb-bl{display:flex;gap:12px;font-size:12.5px;color:var(--sub);margin-top:3px}.sb-bl i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}" +
    ".sb-t{width:100%;border-collapse:collapse;margin-top:8px;font-size:13px}.sb-t th{min-width:60px;font-weight:400;color:var(--sub);font-size:12px;padding:3px 2px;text-align:center;line-height:1.25}" +
    ".sb-t td{white-space:nowrap;padding:6px 2px;border-top:1px solid var(--line);text-align:center;font-variant-numeric:tabular-nums}.sb-t td:first-child{text-align:left}.sb-t td:first-child{white-space:normal}.sb-t td small{display:block;color:var(--sub);font-size:12px;overflow-wrap:anywhere}" +
    ".sb-send{margin-top:10px;width:100%;border:0;border-radius:12px;padding:11px;background:#2f6feb;color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer}";
  document.head.appendChild(css);
})();
