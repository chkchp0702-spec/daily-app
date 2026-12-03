/* C. Investing — 차트·그림 도우미 (SVG/HTML, 외부 라이브러리 없음)
   색: 상승 빨강 / 하락 파랑 (한국식), 범주 색은 고정 순서 (검증된 다크 팔레트) */
/* 🔧 12/3 자가 업그레이드: 「−0.0%」 고침 — −0.004 같은 값이 반올림하면 0.0 인데 부호만 남던 것(앱 전체 부호 붙이는 함수 32곳이 이걸 씀) */
function __sg(v, d, m){ var s = Math.abs(+v).toFixed(d == null ? 1 : d); return (+s === 0 ? "" : v > 0 ? "+" : m) + s; }
var V = (function(){
  var UP = "#e66767", DN = "#3987e5", MID = "#2a3142";
  var CAT = ["#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#9085e9"];
  // 섹터 11개 고정 색 (10/11 사용자: "섹터 색깔과 글자색 일치") — 차트마다 같은 섹터는 같은 색, 겹치는 색 없음
  var SECC = {"Technology": "#2563eb", "Energy": "#ea580c", "Financial Services": "#0d9488", "Healthcare": "#db2777", "Industrials": "#b45309",
              "Basic Materials": "#7c3aed", "Consumer Cyclical": "#dc2626", "Consumer Defensive": "#16a34a", "Utilities": "#ca8a04",
              "Real Estate": "#64748b", "Communication Services": "#0891b2"};
  // 세부 섹터 30개 (10/11) — 계열(큰 섹터)이 비슷한 색, 서로는 구분되게
  var SUBC = {semi: "#1d4ed8", soft: "#0ea5e9", hw: "#6366f1", bio: "#db2777", pharma: "#a21caf", medtech: "#f43f5e",
              defense: "#475569", power_eq: "#f59e0b", machine: "#b45309", build: "#92400e", transport: "#0f766e", biz: "#64748b",
              bank: "#059669", broker: "#14b8a6", insure: "#047857", auto: "#dc2626", retail: "#ea580c", fashion: "#c026d3", leisure: "#f97316",
              internet: "#7c3aed", media: "#9333ea", telecom: "#0891b2", util: "#ca8a04", renew: "#65a30d", chem: "#7e22ce", steel: "#57534e",
              gold: "#d4a106", food: "#16a34a", energy: "#b91c1c", realty: "#78716c"};
  function secCol(k, i){ return SUBC[k] || SECC[k] || (/^other_/.test(k || "") ? "#94a3b8" : CAT[(i || 0) % 6]); }
  // 계열 고르기 칩 (시계·지도) — 큰 섹터 → 계열
  var FAM = {"Technology": "it", "Healthcare": "hc", "Industrials": "ind", "Financial Services": "fin", "Consumer Cyclical": "con", "Consumer Defensive": "con",
             "Communication Services": "com", "Basic Materials": "mat", "Energy": "mat", "Utilities": "mat", "Real Estate": "re"};
  var FAMS = [["", "전체"], ["it", "💻 IT"], ["hc", "💊 헬스"], ["ind", "🏭 산업"], ["fin", "🏦 금융"], ["con", "🛍️ 소비"], ["com", "📡 통신·미디어"], ["mat", "⛏️ 소재·에너지"], ["re", "🏘️ 부동산"]];
  function shortSec(n){ n = String(n || "").replace(/\(.*\)/, ""); return n.length > 6 && n.indexOf("·") > 0 ? n.split("·")[0] : n; }   // 차트 글씨는 짧게 (전체 이름은 눌렀을 때)
  function topSet(ss, n){ var a = ss.slice().sort(function(x, y){ return (Math.abs(y.r5 || 0) + Math.abs(y.r20 || 0) / 2) - (Math.abs(x.r5 || 0) + Math.abs(x.r20 || 0) / 2); }); var o = {}; a.slice(0, n).forEach(function(x){ o[x.k] = 1; }); return o; }
  function famOf(x){ return FAM[x.p || x.k] || ""; }
  function famChips(id){ var f = ""; try { f = (window.store && store.secf) || ""; } catch(x) {}
    return '<div class="famc" data-famfor="' + id + '">' + FAMS.map(function(a){ return '<button data-ffam="' + a[0] + '"' + (a[0] === f ? ' class="on"' : '') + '>' + a[1] + '</button>'; }).join("") + '</div>' +
      '<div class="famh">세부 섹터 30개 · 「전체」엔 많이 움직인 10곳만 이름 · 계열을 누르면 그 섹터들만</div>'; }
  var FLAGS = {US:"🇺🇸", KR:"🇰🇷", JP:"🇯🇵", CN:"🇨🇳", HK:"🇭🇰"};
  var MKT = {US:"미국", KR:"한국", JP:"일본", CN:"중국", HK:"홍콩"};

  function e(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  /* 원본 리포트의 강조 태그(b, em, i, br)만 살린다 */
  function rich(s){ return e(s).replace(/&lt;(\/?)(b|em|i|strong)&gt;/g, "<$1$2>").replace(/&lt;br\s*\/?&gt;/g, "<br>"); }
  function sgn(v, d){ if (v == null || isNaN(v)) return "–"; d = d == null ? 1 : d; return __sg(v, d, "-"); }
  function cls(v){ return v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function fmt(v){ if (v == null || isNaN(v)) return "–"; var a = Math.abs(v);
    return a >= 1000 ? Math.round(v).toLocaleString("en-US") : a >= 100 ? (+v).toFixed(1) : (+v).toFixed(2); }

  /* ---------- 탭/터치 툴팁: data-tip 이 있는 요소 ---------- */
  var tipEl = null;
  function showTip(t, x, y){
    if (!tipEl){ tipEl = document.createElement("div"); tipEl.className = "vtip"; document.body.appendChild(tipEl); }
    tipEl.innerHTML = t; tipEl.style.display = "block";
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    var L = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8);
    var T = y - h - 14; if (T < 8) T = y + 18;
    tipEl.style.left = L + "px"; tipEl.style.top = T + "px";
  }
  function hideTip(){ if (tipEl) tipEl.style.display = "none"; }
  function onTip(ev){
    var t = ev.target.closest && ev.target.closest("[data-tip]");
    if (!t){ hideTip(); return; }
    var p = ev.touches ? ev.touches[0] : ev;
    showTip(t.getAttribute("data-tip"), p.clientX, p.clientY);
  }
  document.addEventListener("pointerover", function(ev){ if (ev.pointerType === "mouse") onTip(ev); cross(ev.target); });
  document.addEventListener("pointerdown", function(ev){ onTip(ev); scrub = !!(ev.target.closest && ev.target.closest("svg.lc")); cross(ev.target); });
  // ④ 선 그래프는 손가락으로 좌우로 끌면 그 날짜 값이 따라온다
  var scrub = false;
  document.addEventListener("pointermove", function(ev){
    if (!scrub || ev.pointerType === "mouse") return;
    var el = document.elementFromPoint(ev.clientX, ev.clientY), t = el && el.closest && el.closest("svg.lc [data-tip]");
    if (t){ showTip(t.getAttribute("data-tip"), ev.clientX, ev.clientY); cross(t); }
  }, {passive: true});
  ["pointerup", "pointercancel"].forEach(function(k){ document.addEventListener(k, function(){ scrub = false; }); });
  function cross(t){
    var r = t && t.closest && t.closest("svg.lc rect[data-tip]"); if (!r) return;
    var sv = r.ownerSVGElement, ln = sv.querySelector("line.lc-x");
    if (!ln){ ln = document.createElementNS("http://www.w3.org/2000/svg", "line"); ln.setAttribute("class", "lc-x"); sv.insertBefore(ln, sv.querySelector("rect[data-tip]")); }
    var X = +(r.getAttribute("data-x") || (+r.getAttribute("x") + +r.getAttribute("width") / 2));
    ln.setAttribute("x1", X); ln.setAttribute("x2", X); ln.setAttribute("y1", 0); ln.setAttribute("y2", r.getAttribute("height"));
  }
  window.addEventListener("scroll", hideTip, {passive:true});

  /* ---------- 작은 가격 그래프 ---------- */
  // opt: {w,h, ref:{v,label}, band:[lo,hi], mark:index, color}
  function spark(vals, opt){
    opt = opt || {};
    vals = (vals || []).filter(function(v){ return v != null && !isNaN(v); });
    var W = opt.w || 300, H = opt.h || 70, pad = 4;
    if (vals.length < 2) return '<div class="spark-empty">차트 준비 중</div>';
    var ext = vals.slice();
    if (opt.ref) ext.push(opt.ref.v);
    if (opt.band) ext.push(opt.band[0], opt.band[1]);
    var lo = Math.min.apply(null, ext), hi = Math.max.apply(null, ext), r = (hi - lo) || 1;
    lo -= r * 0.06; hi += r * 0.06; r = hi - lo;
    var st = (W - pad * 2) / (vals.length - 1);
    var y = function(v){ return pad + (hi - v) / r * (H - pad * 2); };
    var pts = vals.map(function(v, i){ return [pad + i * st, y(v)]; });
    var line = pts.map(function(p){ return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
    var up = vals[vals.length - 1] >= vals[0], c = opt.color || (up ? UP : DN), last = pts[pts.length - 1];
    var id = "g" + Math.random().toString(36).slice(2, 8);
    var s = '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".28"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>';
    if (opt.band) s += '<rect x="0" width="' + W + '" y="' + y(opt.band[1]).toFixed(1) + '" height="' + Math.max(1, y(opt.band[0]) - y(opt.band[1])).toFixed(1) + '" fill="#ffffff" opacity=".06"/>';
    s += '<polygon points="' + pts[0][0].toFixed(1) + ',' + H + ' ' + line + ' ' + last[0].toFixed(1) + ',' + H + '" fill="url(#' + id + ')"/>' +
         '<polyline points="' + line + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>';
    if (opt.ref) s += '<line x1="0" x2="' + W + '" y1="' + y(opt.ref.v).toFixed(1) + '" y2="' + y(opt.ref.v).toFixed(1) + '" stroke="#e8ecf4" stroke-opacity=".55" stroke-dasharray="4 4" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    if (opt.mark != null && pts[opt.mark]) s += '<line x1="' + pts[opt.mark][0].toFixed(1) + '" x2="' + pts[opt.mark][0].toFixed(1) + '" y1="0" y2="' + H + '" stroke="#e8ecf4" stroke-opacity=".35" stroke-width="1" vector-effect="non-scaling-stroke"/>';
    s += '</svg><span class="spark-dot" style="left:' + (last[0] / W * 100).toFixed(2) + '%;top:' + (last[1] / H * 100).toFixed(2) + '%;background:' + c + '"></span>';
    if (opt.ref && opt.ref.label) s += '<span class="spark-ref" style="top:' + (y(opt.ref.v) / H * 100).toFixed(2) + '%">' + e(opt.ref.label) + '</span>';
    return '<div class="sparkw" style="height:' + H + 'px">' + s + '</div>';
  }

  /* ---------- 가로 막대 (크기) ---------- */
  // rows: [{label, v, text, sub, tip, color, onclick}] — opt: {max, color, unit}
  function hbars(rows, opt){
    opt = opt || {};
    var mx = opt.max || Math.max.apply(null, rows.map(function(r){ return Math.abs(r.v) || 0; }).concat([1e-9]));
    return '<div class="hb">' + rows.map(function(r){
      var w = Math.max(2, Math.abs(r.v) / mx * 100);
      return '<div class="hb-row"' + (r.tip ? ' data-tip="' + e(r.tip) + '"' : '') + (r.attr || '') + '>' +
        '<div class="hb-l">' + r.label + (r.sub ? '<small>' + e(r.sub) + '</small>' : '') + '</div>' +
        '<div class="hb-t"><div class="hb-f" style="width:' + w.toFixed(1) + '%;background:' + (r.color || opt.color || "var(--c)") + '"></div></div>' +
        '<div class="hb-v">' + (r.text != null ? r.text : fmt(r.v) + (opt.unit || "")) + '</div></div>';
    }).join("") + '</div>';
  }

  /* ---------- 가운데 0 기준 막대 (상승/하락) ---------- */
  function dbars(rows, opt){
    opt = opt || {};
    var mx = opt.max || Math.max.apply(null, rows.map(function(r){ return Math.abs(r.v) || 0; }).concat([1e-9]));
    return '<div class="db">' + rows.map(function(r){
      var w = Math.abs(r.v) / mx * 50, pos = r.v >= 0;
      return '<div class="db-row"' + (r.tip ? ' data-tip="' + e(r.tip) + '"' : '') + (r.attr || '') + '><div class="db-l">' + r.label + '</div>' +
        '<div class="db-t"><span class="db-z"></span><div class="db-f" style="' + (pos ? 'left:50%' : 'right:50%') + ';width:' + w.toFixed(1) + '%;background:' + (pos ? UP : DN) + '"></div></div>' +
        '<div class="db-v ' + cls(r.v) + '">' + (r.text != null ? r.text : sgn(r.v) + (opt.unit == null ? "%" : opt.unit)) + '</div></div>';
    }).join("") + '</div>';
  }

  /* ---------- 세로 막대 (날짜별, 상승/하락) ---------- */
  // rows: [{label, v, tip, top}]
  function cols(rows, opt){
    opt = opt || {};
    var H = opt.h || 120;
    var hi = Math.max(0, Math.max.apply(null, rows.map(function(r){ return r.v || 0; })));
    var lo = Math.min(0, Math.min.apply(null, rows.map(function(r){ return r.v || 0; })));
    var rng = (hi - lo) || 1;
    // 값 라벨 자리 (위·아래 14px) 를 남기고 그린다
    var P = 16, plot = H - P * 2;
    var Y = function(v){ return P + (hi - v) / rng * plot; };
    var z = Y(0);
    // 10/31: 막대가 많으면(390px 화면에 20개 → 칸 13px, 「10/01」 글자 36px) 날짜·값 글자가 서로 겹쳐 못 읽음 → 맨 끝부터 k칸마다 하나만 글자(누르면 data-tip 으로 전부)
    //        부른 쪽이 이미 라벨을 골라 비운 경우(나침반 5칸마다)는 그대로
    var n = rows.length, K = (n > 10 && rows.every(function(r){ return r.label; })) ? Math.ceil(n / 7) : 1;
    return '<div class="vc" style="height:' + H + 'px"><span class="vc-z" style="top:' + z.toFixed(1) + 'px"></span>' + rows.map(function(r, i){
      if (K > 1 && (n - 1 - i) % K) r = {label: "", v: r.v, tip: r.tip || (r.label + (r.top ? " " + r.top : "")), color: r.color};
      var v = r.v || 0, y1 = Y(v), top = Math.min(z, y1), h = Math.max(1, Math.abs(y1 - z));
      var lab = r.top ? '<span class="vc-n" style="top:' + (v >= 0 ? (top - 14) : (top + h + 2)).toFixed(1) + 'px">' + e(r.top) + '</span>' : '';
      return '<div class="vc-c"' + (r.tip ? ' data-tip="' + e(r.tip) + '"' : '') + '><div class="vc-b" style="top:' + top.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px;background:' + (r.color || (v >= 0 ? UP : DN)) + '"></div>' +
             lab + '<span class="vc-x">' + e(r.label) + '</span></div>';
    }).join("") + '</div>';
  }

  /* ---------- 선 그래프 (여러 줄, 축 하나) ---------- */
  // series: [{name, color, vals:[...]}], labels: [...]
  function lines(series, labels, opt){
    opt = opt || {};
    // 10/14 A9-2: opt.endLabels = 선 끝에 「이름 값」 (오른쪽 눈금 숫자는 뺌 — 눈금이 끝값처럼 읽히던 문제) · opt.nolegend = 범례 줄 없음
    var W = 340, H = opt.h || 170, L = 6, R = opt.endLabels ? 84 : 52, T = 10, B = 22;
    var all = [];
    series.forEach(function(s){ s.vals.forEach(function(v){ if (v != null) all.push(v); }); });
    if (!all.length || labels.length < 2) return '<div class="spark-empty">데이터가 더 쌓이면 그려져요</div>';
    var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), r = (hi - lo) || 1;
    lo -= r * 0.1; hi += r * 0.1; r = hi - lo;
    var n = labels.length, x = function(i){ return L + i * (W - L - R) / (n - 1); }, y = function(v){ return T + (hi - v) / r * (H - T - B); };
    var s = '<svg class="lc" viewBox="0 0 ' + W + ' ' + H + '">';
    if (opt.niceTicks){   // 10/14 A11-2: 눈금을 둥근 수(0·1·2·5…)로 — 어중간한 값(2.29·−4.04…) 대신. endLabels 와 같이 쓰면 눈금 글자는 왼쪽 위에 작게
      var steps = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100], st = steps[steps.length - 1];
      var tf = function(v){ return (v > 0 ? "+" : v < 0 ? "−" : "") + String(+Math.abs(v).toFixed(2)); };
      for (var si = 0; si < steps.length; si++){ if (r / steps[si] <= 5){ st = steps[si]; break; } }
      for (var tv = Math.ceil(lo / st) * st; tv <= hi + 1e-9; tv += st){ var tvr = Math.round(tv / st) * st; if (Math.abs(tvr) < 1e-9) tvr = 0;
        s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(tvr).toFixed(1) + '" y2="' + y(tvr).toFixed(1) + '" class="lc-g"/>' +
          (opt.endLabels ? '<text x="' + (L + 2) + '" y="' + (y(tvr) - 2).toFixed(1) + '" class="lc-a" style="font-size:9px;opacity:.85;paint-order:stroke;stroke:var(--panel);stroke-width:3px">' + tf(tvr) + (opt.unit || "") + '</text>'
                         : '<text x="' + (W - R + 4) + '" y="' + (y(tvr) + 3).toFixed(1) + '" class="lc-a">' + tf(tvr) + (opt.unit || "") + '</text>'); }
    } else
    for (var g = 0; g < 3; g++){ var gv = lo + r * (g + 0.5) / 3; s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(gv).toFixed(1) + '" y2="' + y(gv).toFixed(1) + '" class="lc-g"/>' +
      (opt.endLabels ? '' : '<text x="' + (W - R + 4) + '" y="' + (y(gv) + 3).toFixed(1) + '" class="lc-a">' + fmt(gv) + (opt.unit || "") + '</text>'); }
    if (opt.zero && lo < 0 && hi > 0) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(0).toFixed(1) + '" y2="' + y(0).toFixed(1) + '" class="lc-z"/>';
    s += '<text x="' + L + '" y="' + (H - 6) + '" class="lc-a">' + e(labels[0]) + '</text><text x="' + (W - R) + '" y="' + (H - 6) + '" class="lc-a" text-anchor="end">' + e(labels[n - 1]) + '</text>';
    var ends = [];
    series.forEach(function(sr){
      var p = []; sr.vals.forEach(function(v, i){ if (v != null) p.push([x(i), y(v), v]); });
      if (!p.length) return;
      s += '<polyline points="' + p.map(function(q){ return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ") + '" fill="none" stroke="' + sr.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (sr.dash ? ' stroke-dasharray="4 4"' : '') + '/>';
      if (opt.nodots){ var lq = p[p.length - 1]; s += '<circle cx="' + lq[0].toFixed(1) + '" cy="' + lq[1].toFixed(1) + '" r="4" fill="' + sr.color + '" stroke="#121826" stroke-width="2"/>'; }
      else p.forEach(function(q){ s += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.5" fill="' + sr.color + '" stroke="#121826" stroke-width="1.5"/>'; });
      ends.push([p[p.length - 1][1], sr, p[p.length - 1][2]]);
    });
    if (opt.endLabels){   // 선 끝 라벨 — 겹치면 위아래로 밀고, 선 끝과 라벨을 가는 선으로 이음
      ends.sort(function(a, b){ return a[0] - b[0]; });
      for (var k2 = 1; k2 < ends.length; k2++) if (ends[k2][0] - ends[k2 - 1][0] < 13) ends[k2][0] = ends[k2 - 1][0] + 13;
      var yTop = T + 5, yBot = H - B - 3;
      for (var k3 = ends.length - 1; k3 >= 0; k3--){ if (ends[k3][0] > yBot) ends[k3][0] = yBot; if (k3 < ends.length - 1 && ends[k3 + 1][0] - ends[k3][0] < 13) ends[k3][0] = ends[k3 + 1][0] - 13; }
      ends.forEach(function(en){ var yy = Math.max(yTop, en[0]), sr = en[1];
        s += '<text x="' + (W - R + 6) + '" y="' + (yy + 3.5).toFixed(1) + '" class="lc-a lc-e" style="fill:' + sr.color + ';font-weight:700">' + e(sr.short || sr.name) + ' ' + fmt(en[2]) + (opt.unit || "") + '</text>'; });
    }
    // ② 표시점 (opt.marks = [{i, color, t}]) — 비중 바뀐 날·킥 매매 등
    var mk = {};
    (opt.marks || []).forEach(function(m){ if (m.i == null || m.i < 0 || m.i >= n) return; var X = x(m.i).toFixed(1);
      s += '<line x1="' + X + '" x2="' + X + '" y1="' + T + '" y2="' + (H - B) + '" stroke="' + m.color + '" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>' +
           '<circle cx="' + X + '" cy="' + (H - B + 4) + '" r="3.2" fill="' + m.color + '"/>';
      (mk[m.i] = mk[m.i] || []).push(m.t); });
    // 끝 라벨 (겹치지 않게)
    ends.sort(function(a, b){ return a[0] - b[0]; });
    for (var k = 1; k < ends.length; k++) if (ends[k][0] - ends[k - 1][0] < 12) ends[k][0] = ends[k - 1][0] + 12;
    // 탭 영역 (날짜별)
    for (var i = 0; i < n; i++){
      var tip = "<b>" + e(labels[i]) + "</b>" + series.map(function(sr){ return sr.vals[i] == null ? "" : '<br><i style="background:' + sr.color + '"></i>' + e(sr.name) + " " + fmt(sr.vals[i]) + (opt.unit || ""); }).join("") +
        (mk[i] ? mk[i].map(function(t){ return "<br>" + e(t); }).join("") : "");
      var x0 = i === 0 ? 0 : (x(i - 1) + x(i)) / 2, x1 = i === n - 1 ? W - R : (x(i) + x(i + 1)) / 2;
      s += '<rect x="' + x0.toFixed(1) + '" y="0" width="' + (x1 - x0).toFixed(1) + '" height="' + (H - B) + '" fill="transparent" data-x="' + x(i).toFixed(1) + '" data-tip="' + e(tip) + '"/>';
    }
    s += '</svg>';
    var leg = series.length > 1 && !opt.nolegend ? '<div class="lg">' + series.map(function(sr){ var lv = sr.vals.filter(function(v){ return v != null; }).pop();
      return '<span><i style="background:' + sr.color + '"></i>' + e(sr.name) + ' <b>' + fmt(lv) + (opt.unit || "") + '</b></span>'; }).join("") + '</div>' : "";
    return leg + s;
  }

  /* ---------- 도넛 ---------- */
  function donut(segs, center, sub){
    var tot = segs.reduce(function(a, s){ return a + s.v; }, 0) || 1, a0 = -Math.PI / 2, R = 46, r = 30, s = "";
    segs.forEach(function(sg){
      var a1 = a0 + sg.v / tot * Math.PI * 2, gap = 0.025;
      var A = a0 + gap, Bn = a1 - gap; if (Bn < A) Bn = A + 0.001;
      var big = Bn - A > Math.PI ? 1 : 0;
      var p = function(rad, ang){ return (60 + rad * Math.cos(ang)).toFixed(2) + "," + (60 + rad * Math.sin(ang)).toFixed(2); };
      s += '<path d="M' + p(R, A) + ' A' + R + ',' + R + ' 0 ' + big + ' 1 ' + p(R, Bn) + ' L' + p(r, Bn) + ' A' + r + ',' + r + ' 0 ' + big + ' 0 ' + p(r, A) + 'Z" fill="' + sg.color + '" data-tip="' + e("<b>" + sg.label + "</b> " + sg.v + "%") + '"/>';
      a0 = a1;
    });
    return '<div class="dn-w"><svg viewBox="0 0 120 120" class="dnut">' + s + '<text x="60" y="58" text-anchor="middle" class="dn-c">' + e(center) + '</text><text x="60" y="73" text-anchor="middle" class="dn-s">' + e(sub || "") + '</text></svg>' +
      '<div class="dn-l">' + segs.map(function(sg){ return '<div><i style="background:' + sg.color + '"></i><span>' + e(sg.label) + '</span><b>' + sg.v + '%</b></div>'; }).join("") + '</div></div>';
  }

  /* ---------- 진행 막대 ---------- */
  function progress(n, of, color){
    var w = of ? Math.min(100, n / of * 100) : 0;
    return '<div class="pg"><div class="pg-f" style="width:' + w.toFixed(1) + '%;background:' + (color || "var(--c)") + '"></div></div>';
  }

  /* ---------- 단타 알람: 최저~최고 범위 막대 ---------- */
  function range(lo, hi, now){
    if (lo == null || hi == null) return "";
    var a = Math.min(lo, 0, now == null ? 0 : now), b = Math.max(hi, 0, now == null ? 0 : now);
    if (b - a < 2){ var m = (a + b) / 2; a = m - 1; b = m + 1; }
    var X = function(v){ return ((v - a) / (b - a) * 100).toFixed(1) + "%"; };
    return '<div class="rg"><div class="rg-t"></div>' +
      '<div class="rg-r" style="left:' + X(lo) + ';width:calc(' + X(hi) + ' - ' + X(lo) + ')"></div>' +
      '<span class="rg-z" style="left:' + X(0) + '"><em>알람가</em></span>' +
      (now != null ? '<span class="rg-n ' + cls(now) + '" style="left:' + X(now) + '"><em class="' + (parseFloat(X(now)) > 78 ? "r" : parseFloat(X(now)) < 22 ? "l" : "") + '">현재 ' + sgn(now) + '%</em></span>' : '') +
      '<span class="rg-e" style="left:0">' + sgn(lo) + '%</span><span class="rg-e" style="right:0">' + sgn(hi) + '%</span></div>';
  }

  /* ---------- 히트맵 색 (가운데 회색, 위 빨강, 아래 파랑) ---------- */
  function heat(v, mx){
    if (v == null || isNaN(v)) return "transparent";
    var t = Math.max(-1, Math.min(1, v / (mx || 1)));
    var mix = function(c1, c2, k){ var a = [1, 3, 5].map(function(i){ return parseInt(c1.substr(i, 2), 16); }), b = [1, 3, 5].map(function(i){ return parseInt(c2.substr(i, 2), 16); });
      return "rgb(" + a.map(function(x, i){ return Math.round(x + (b[i] - x) * k); }).join(",") + ")"; };
    return t >= 0 ? mix(MID, "#c94a4a", Math.sqrt(t)) : mix(MID, "#2f6fd0", Math.sqrt(-t));
  }

  /* ---------- 가격 데이터 (원페이지 DB의 주간 종가) ---------- */
  var PRICE = {}, PEND = {};
  var OPD = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/opdata/";
  function fnv(str){ var h = 0x811c9dc5, b = new TextEncoder().encode(str); for (var i = 0; i < b.length; i++){ h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  function shard(sym){ var x = (fnv(sym) % 256).toString(16); return x.length < 2 ? "0" + x : x; }
  function loadShard(sh){
    if (PRICE[sh]) return Promise.resolve(PRICE[sh]);
    if (!PEND[sh]) PEND[sh] = fetch(OPD + "p/" + sh + ".json").then(function(r){ return r.ok ? r.json() : {}; }).catch(function(){ return {}; }).then(function(j){ PRICE[sh] = j; return j; });
    return PEND[sh];
  }
  // 코드 → [날짜, 종가, 전일, 1년고, 1년저, 시작일, [주간종가]] (한국 6자리는 .KS → .KQ 순서로)
  function price(code){
    var c = String(code || "");
    var cands = /^\d{6}$/.test(c) ? [c + ".KS", c + ".KQ"] : [c];
    return Promise.all(cands.map(function(s){ return loadShard(shard(s)).then(function(j){ return j[s]; }); }))
      .then(function(r){ var hit = null; for (var i = 0; i < r.length; i++) if (r[i]){ hit = r[i]; break; }
        return hit && window.LIVEPX ? LIVEPX.load().then(function(){ return LIVEPX.apply(c, hit); }, function(){ return hit; }) : hit; });   // 💹 장중엔 지금 값
  }
  /* 화면의 [data-spark] 자리에 차트 채우기: data-spark=코드, data-ref=기준가, data-band="lo,hi", data-label */
  function fillSparks(root){
    [].forEach.call((root || document).querySelectorAll("[data-spark]:not([data-done])"), function(el){
      el.setAttribute("data-done", "1");
      price(el.getAttribute("data-spark")).then(function(p){
        if (!p){ el.innerHTML = '<div class="spark-empty">가격 없음</div>'; return; }
        var ref = el.getAttribute("data-ref"), band = el.getAttribute("data-band");
        var o = {h: +(el.getAttribute("data-h") || 64)};
        if (ref) o.ref = {v: +ref, label: el.getAttribute("data-label") || ""};
        if (band){ var b = band.split(","); o.band = [+b[0], +b[1]]; }
        var vals = p[6].slice(); vals[vals.length - 1] = p[1];
        var chg = (vals[vals.length - 1] / vals[0] - 1) * 100;
        el.innerHTML = spark(vals, o) + '<div class="spark-cap"><span>1년</span><b class="' + cls(chg) + '">' + sgn(chg) + '%</b><span>' + (p.lv ? p.lv + ' 지금 ' : p[0].slice(5).replace("-", "/") + ' 종가 ') + fmt(p[1]) + '</span></div>';
      });
    });
  }

  // 표시용 코드: 한국은 6자리, 나머지는 티커 그대로
  function cd(x){ x = String(x || ""); return /^\d{6}\.K[SQ]$/.test(x) ? x.slice(0, 6) : x; }
  return {cd:cd, e:e, rich:rich, sgn:sgn, cls:cls, fmt:fmt, UP:UP, DN:DN, CAT:CAT, secCol:secCol, famOf:famOf, shortSec:shortSec, topSet:topSet, famChips:famChips, FLAGS:FLAGS, MKT:MKT,
          spark:spark, hbars:hbars, dbars:dbars, cols:cols, lines:lines, donut:donut, progress:progress, range:range, heat:heat,
          price:price, fillSparks:fillSparks, hideTip:hideTip};
})();
