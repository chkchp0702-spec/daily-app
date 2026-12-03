/* 🪭 12/3 A12/3-1 「지나온 후보 부채꼴 — 앱이 띄운 뒤 실제로 어디로 갔나」 (사용자 12/3 「네 추천대로 해」)
   👀 오늘 눈여겨볼 종목(pick.js)을 펼치면 맨 위에 그림 한 장:
   ① 가로 = 신호 뒤 거래일 0→20 · 세로 = 신호 날 값에서 오르내린 %
   ② 고른 시장 하나(칩 · 기본 = 목록 맨 위 후보의 시장)의 지난 실제 컵 신호가 옅은 선으로 깔리고,
      날마다 가운데 값(중간값) 줄 + 4개 중 가운데 2개(25~75%) 띠가 부채꼴로 퍼짐
   ③ 오늘 목록에 있는 후보는 굵은 선(그 종목 신호 뒤 지금까지 걸어온 길) · 끝에 점 — 「이 점이 앞으로 들어갈 길」
   ④ 목록에서 −10% 밑으로 밀려 사라진 후보도 옅은 선으로 그대로 남음(숨기지 않음)
   ⑤ 선 근처를 누르면 그 종목·신호 날짜·지금 오르내림
   ⑥ 머리에 「신호 N개 · 서로 다른 날 M일」 — M 이 10일 밑이면 띠·중간값을 그리지 않고 선만(한두 번의 하락장을 찍은 사진일 수 있어서)
   자료: archive/x/perf_cup.json signals[].path(이미 날마다 갱신 · 새 자료 없음) · 새 판정 없음 · 예측 아님 · 사라는 뜻 아님 */
(function(){
  var MK = null, P = null, T0 = 0, BUSY = false, PICK = null, XMAX = 20;
  var NM = {KR: "한국", US: "미국", JP: "일본", HK: "홍콩", CN: "중국"}, ORD = ["KR", "US", "JP", "HK", "CN"];
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function sg(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v).toFixed(1); return (+a === 0 ? "" : v > 0 ? "+" : "−") + a + "%"; }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function nm(s){ return String(s || "").replace(/\s+-\s+.*$/, "").replace(/\s+(Common|Class [A-Z]|Ordinary|American Depositary).*$/i, "").replace(/,?\s+(Inc|Corp|Corporation|Co|Ltd|Limited|plc|N\.V|S\.A|Holdings?|Group|CORP|CO|LTD|INC)\.?$/i, "").trim(); }
  function mkt(c){ c = String(c || ""); if (/\.K[SQ]$/.test(c)) return "KR"; if (/\.T$/.test(c)) return "JP"; if (/\.HK$/.test(c)) return "HK"; if (/\.S[SZ]$/.test(c)) return "CN"; return "US"; }
  function load(){
    if (P && Date.now() - T0 < 600000) return Promise.resolve(P);
    if (BUSY || !window.getJSON) return Promise.resolve(P); BUSY = true;
    return getJSON("archive/x/perf_cup.json?" + Math.floor(Date.now() / 600000), {ttl: 600000}).then(function(j){ BUSY = false; if (j && j.signals) { P = j; T0 = Date.now(); } return P; }, function(){ BUSY = false; return P; });
  }
  /* 오늘 목록의 ☕ 컵 후보 코드(🪃 바닥 반등 줄은 뺌) — 순서 그대로 */
  function cands(){
    var b = document.querySelector("#pickbox .pk-b"); if (!b) return [];
    var out = [], cup = false;
    Array.prototype.forEach.call(b.children, function(n){
      if (n.classList.contains("pk-k")) { cup = /☕/.test(n.textContent); return; }
      if (!cup) return;
      var rows = n.matches && n.matches(".pk-r[data-op]") ? [n] : n.querySelectorAll ? n.querySelectorAll(".pk-r[data-op]") : [];
      Array.prototype.forEach.call(rows, function(r){ out.push({code: r.getAttribute("data-op"), off: r.classList.contains("off")}); });
    });
    return out;
  }
  function q(a, p){ if (!a.length) return null; var s = a.slice().sort(function(x, y){ return x - y; }), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function model(m){
    var S = P.signals.filter(function(s){ return s.mkt === m && s.path && s.path.length; });
    var days = {}; S.forEach(function(s){ days[s.d0] = 1; });
    var C = cands(), cs = {}, mine = [];
    C.forEach(function(c){ cs[c.code] = c; });
    S.forEach(function(s){ if (cs[s.code]) mine.push(s); });
    var st = [];
    for (var t = 0; t <= XMAX; t++){
      var v = S.filter(function(s){ return s.path.length > t; }).map(function(s){ return s.path[t]; });
      st.push(v.length >= 5 ? {n: v.length, md: q(v, .5), lo: q(v, .25), hi: q(v, .75)} : null);
    }
    var last = null; for (var k = XMAX; k >= 0; k--) if (st[k]) { last = k; break; }
    return {m: m, S: S, M: Object.keys(days).length, mine: mine, st: st, last: last, band: Object.keys(days).length >= 10};
  }
  function chart(D){
    var W = 340, H = 196, L = 34, R = 8, T = 10, B = 22, w = W - L - R, h = H - T - B;
    var vals = [0];
    D.st.forEach(function(x){ if (x && D.band) vals.push(x.lo, x.hi); });
    D.S.forEach(function(s){ s.path.slice(0, XMAX + 1).forEach(function(v){ vals.push(v); }); });
    var lo = Math.max(-50, Math.min.apply(null, vals)), hi = Math.min(50, Math.max.apply(null, vals));
    var sp = Math.max(10, hi - lo); lo = Math.floor((lo - sp * .06) / 5) * 5; hi = Math.ceil((hi + sp * .06) / 5) * 5;
    function X(t){ return L + w * t / XMAX; } function Y(v){ return T + h * (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo); }
    function line(a){ return a.slice(0, XMAX + 1).map(function(v, i){ return (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); }).join(""); }
    var g = "", step = (hi - lo) > 40 ? 20 : 10;
    for (var v = Math.ceil(lo / step) * step; v <= hi; v += step)
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" class="fn-g' + (v === 0 ? ' z' : '') + '"/><text x="' + (L - 4) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" class="fn-t" text-anchor="end">' + (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + '</text>';
    [0, 5, 10, 15, 20].forEach(function(t){ g += '<text x="' + (t === XMAX ? W - R : t ? X(t) : L - 2).toFixed(1) + '" y="' + (H - 6) + '" class="fn-t" text-anchor="' + (t === XMAX ? "end" : t ? "middle" : "start") + '">' + (t ? t + "일" : "신호") + '</text>'; });
    var mineSet = {}; D.mine.forEach(function(s){ mineSet[s.code] = 1; });
    var bg = D.S.filter(function(s){ return !mineSet[s.code] && s.path.length > 1; }).map(function(s){ return '<path d="' + line(s.path) + '" class="fn-l"/>'; }).join("");
    var band = "", med = "";
    if (D.band && D.last != null){
      var up = [], dn = [], mm = [];
      for (var t = 0; t <= D.last; t++){ var x = D.st[t]; if (!x) continue; up.push([X(t), Y(x.hi)]); dn.unshift([X(t), Y(x.lo)]); mm.push([X(t), Y(x.md)]); }
      band = '<path d="M' + up.concat(dn).map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + 'Z" class="fn-b"/>';
      med = '<path d="M' + mm.map(function(p){ return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + '" class="fn-m"/>';
      var e0 = D.st[D.last]; med += '<circle cx="' + X(D.last).toFixed(1) + '" cy="' + Y(e0.md).toFixed(1) + '" r="3" class="fn-md"/>';
    }
    var mine = D.mine.map(function(s){ var a = s.path.slice(0, XMAX + 1), i = a.length - 1;
      return '<path d="' + line(a) + '" class="fn-c"/><circle cx="' + X(i).toFixed(1) + '" cy="' + Y(a[i]).toFixed(1) + '" r="3.6" class="fn-cd"/>'; }).join("");
    var mouth = '<circle cx="' + X(0).toFixed(1) + '" cy="' + Y(0).toFixed(1) + '" r="4" class="fn-o"/>';
    D.geo = {X: X, Y: Y, L: L, w: w, W: W, H: H, lo: lo, hi: hi, T: T, h: h};
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="fn-svg" role="img" aria-label="' + e(NM[D.m]) + ' 돌파 신호 뒤 오르내림 부채꼴"><defs><clipPath id="fnclip"><rect x="' + L + '" y="' + T + '" width="' + w + '" height="' + h + '"/></clipPath></defs>' + g +
      '<g clip-path="url(#fnclip)">' + bg + band + med + mine + '</g>' + mouth + '<g class="fn-pin"></g></svg>';
  }
  function html(){
    var have = {}; P.signals.forEach(function(s){ have[s.mkt] = (have[s.mkt] || 0) + 1; });
    var C = cands(), first = C.filter(function(c){ return !c.off; })[0] || C[0];
    if (!MK || !have[MK]) MK = first && have[mkt(first.code)] ? mkt(first.code) : ORD.filter(function(m){ return have[m]; })[0];
    if (!MK) return "";
    var D = model(MK); PICK = D;
    var chips = ORD.filter(function(m){ return have[m]; }).map(function(m){ return '<button type="button" class="fn-ch' + (m === MK ? " on" : "") + '" data-fnm="' + m + '">' + NM[m] + '</button>'; }).join("");
    var head = "신호 " + D.S.length + "개 · 서로 다른 날 " + D.M + "일" + (P.first ? " · " + md(P.first) + "부터" : "");
    var x20 = D.st[XMAX], xl = D.last != null ? D.st[D.last] : null, sum;
    if (!D.band) sum = "신호 난 날이 " + D.M + "일뿐이라 가운데 줄·띠는 안 그려요 — 몇 번의 장을 찍은 사진일 수 있어요. 선 하나하나만 보세요";
    else if (x20) sum = "가운데 값: 신호 20거래일 뒤 " + sg(x20.md) + " · 4개 중 가운데 2개는 " + sg(x20.lo) + " ~ " + sg(x20.hi) + " (20일 채운 " + x20.n + "개)";
    else if (xl) sum = "가운데 값: 신호 " + D.last + "거래일 뒤 " + sg(xl.md) + " (" + xl.n + "개 · 20일 채운 신호는 아직 5개 밑)";
    else sum = "아직 날짜가 짧아요";
    var mineT = D.mine.length ? "굵은 선 = 오늘 목록 후보 " + D.mine.length + "개가 신호 뒤 걸어온 길(끝 점 = 지금)" : "오늘 목록 후보는 이 시장에 없어요 — 왼쪽 흰 점이 오늘 후보의 출발 자리";
    return '<div class="fn-h"><b>🪭 지나온 후보 부채꼴</b><small>앱이 띄운 돌파 신호가 실제로 간 길</small></div>' +
      '<div class="fn-cs">' + chips + '</div><p class="fn-n">' + e(head) + '</p>' + chart(D) +
      '<p class="fn-cap" aria-live="polite">선 근처를 누르면 어떤 종목인지 보여요</p>' +
      '<p class="fn-s">' + e(sum) + '</p><p class="fn-f">' + e(mineT) + ' · 옅은 선 = 지난 신호 하나하나(목록에서 사라진 것 포함) · 실제 기록 · 예측 아님 · 사라는 뜻 아님</p>';
  }
  function draw(){
    var b = document.querySelector("#pickbox .pk-b"); if (!b) return;
    var box = b.querySelector(".fn-box");
    if (!P){ load().then(function(j){ if (j) draw(); }); return; }
    var h = ""; try { h = html(); } catch(x) { h = ""; }
    if (!h){ if (box) box.remove(); return; }
    if (!box){ box = document.createElement("div"); box.className = "fn-box"; box.setAttribute("data-noemo", "1"); var nt = b.querySelector(".pk-nt"); if (nt) nt.insertAdjacentElement("afterend", box); else b.insertBefore(box, b.firstChild); box.__h = ""; }
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
  }
  function pin(ev, svg){
    var D = PICK, G = D && D.geo; if (!G) return;
    var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * G.W / r.width, py = (ev.clientY - r.top) * G.H / r.height;
    var t = Math.max(0, Math.min(XMAX, Math.round((px - G.L) / G.w * XMAX))), best = null, bd = 1e9;
    D.S.forEach(function(s){
      var i = Math.min(t, s.path.length - 1); if (i < 0) return;
      var dx = (G.X(i) - px), dy = (G.Y(s.path[i]) - py), d = dx * dx + dy * dy;
      if (d < bd){ bd = d; best = s; }
    });
    var cap = svg.parentNode.querySelector(".fn-cap"), pg = svg.querySelector(".fn-pin");
    if (!best || bd > 900){ if (cap) cap.textContent = "선 근처를 누르면 어떤 종목인지 보여요"; if (pg) pg.innerHTML = ""; return; }
    var a = best.path.slice(0, XMAX + 1);
    if (pg) pg.innerHTML = '<path d="' + a.map(function(v, i){ return (i ? "L" : "M") + G.X(i).toFixed(1) + " " + G.Y(v).toFixed(1); }).join("") + '" class="fn-p"/>';
    if (cap) cap.textContent = nm(best.name) + " · 신호 " + md(best.d0) + " · " + best.days + "거래일 지남 · 지금 " + sg(best.now) + (best.maxdd != null ? " · 가장 깊이 " + sg(best.maxdd) : "") + (best.maxup != null ? " · 가장 높이 " + sg(best.maxup) : "");
  }
  document.addEventListener("click", function(ev){
    var c = ev.target.closest && ev.target.closest("#pickbox [data-fnm]");
    if (c){ ev.stopPropagation(); MK = c.getAttribute("data-fnm"); draw(); return; }
    var s = ev.target.closest && ev.target.closest("#pickbox .fn-svg");
    if (s){ ev.stopPropagation(); pin(ev, s); }
  }, true);
  var MT = 0; try { new MutationObserver(function(){ clearTimeout(MT); MT = setTimeout(function(){ try { draw(); } catch(x) {} }, 120); }).observe(document.getElementById("main") || document.body, {childList: true, subtree: true}); } catch(x) {}
  window.__fanHtml = function(p, m){ if (p){ P = p; T0 = Date.now(); } if (m) MK = m; return P ? html() : ""; };   // 점검용
  var st = document.createElement("style");
  st.textContent = ".fn-box{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 10px 8px;margin:0 0 10px}" +
    ".fn-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.fn-h b{font-size:14px}.fn-h small{font-size:12px;color:var(--sub)}" +
    ".fn-cs{display:flex;gap:6px;margin:8px 0 4px;flex-wrap:wrap}.fn-ch{font:inherit;font-size:12.5px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--sub);cursor:pointer}.fn-ch.on{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:700}" +
    ".fn-n{margin:2px 0 4px;font-size:12px;color:var(--sub)}.fn-svg{display:block;width:100%;height:auto;touch-action:manipulation;cursor:pointer}" +
    ".fn-g{stroke:var(--line);stroke-width:.6}.fn-g.z{stroke:var(--dim);stroke-width:.9}.fn-t{fill:var(--dim);font-size:9.5px}" +
    ".fn-l{fill:none;stroke:var(--dim);stroke-width:.8;opacity:.28}.fn-b{fill:var(--acc);opacity:.2}.fn-m{fill:none;stroke:var(--acc);stroke-width:2.2}.fn-md{fill:var(--acc)}" +
    ".fn-c{fill:none;stroke:#f5b942;stroke-width:2.2}.fn-cd{fill:#f5b942;stroke:var(--panel);stroke-width:1.2}.fn-o{fill:var(--text);stroke:var(--panel);stroke-width:1.5}.fn-p{fill:none;stroke:var(--text);stroke-width:2}" +
    ".fn-cap{margin:4px 0 2px;font-size:12.5px;color:var(--text);min-height:18px;line-height:1.45;word-break:keep-all}.fn-s{margin:2px 0;font-size:13px;font-weight:700;line-height:1.45;word-break:keep-all}.fn-f{margin:2px 0 0;font-size:11.5px;color:var(--sub);line-height:1.45;word-break:keep-all}";
  document.head.appendChild(st);
})();
