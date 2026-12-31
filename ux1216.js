/* ⏱ 12/16 A12/16-1 「지난번 본 뒤 바뀐 것만 — 열 때마다 'n시간 전 본 뒤' 띠」 (사용자 12/16 「오키 네 추천대로 진행」)
   🏠 오늘 맨 위 한 문장 카드 바로 아래 한 줄:
     「⏱ 2시간 전 본 뒤 — 과창판 몫 100→0% · 🇨🇳 새로 돌아섬 SMIC · 컵 대기 2→1 · 질문 1개 바뀜」
     바뀐 게 없으면 「⏱ 2시간 전 본 뒤 그대로 ✓ — 안 봐도 돼요」
   · 「상태」만 비교(숫자 잔떨림은 뺌): 13곳 주식 몫 · 종가 판정 날짜 · 선까지 거리 2%p 넘게 움직임 / 선을 넘음·내려감
     · ☎️ 질문 3개 · 👀 컵 돌파·대기·바닥 반등 수 · 🇨🇳 크는데 바닥권에서 돌아선 종목 이름
   · 칩을 누르면 그 카드로 내려가 잠깐 반짝 · 바뀐 카드 모서리에 노란 점
   · 「지난번」 = 10분 넘게 지난 마지막 열람(10분 안에 다시 열면 같은 비교를 그대로 보여 줌)
   자료: say.js 와 같은 숫자(window.__ezE.grid) · pb_today.json orders.asof · 화면의 ☎️·👀 글자 · archive/x/cn_growth.json
   저장: 이 휴대폰 localStorage("seen1216")만 — 서버에 안 올림 · 새 판정 없음 · 사라·팔라는 말 없음
   끄기: index.html 📦list 에서 이 줄 빼기. */
(function(){
  var D = document, KEY = "seen1216", GAP = 10 * 60000, DIST = 2;
  var MORE = false, DIFF = null, PREV_T = 0, CN = null, ASOF = "", BUSY = false;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function f1(v){ return (+v).toFixed(1); }
  function rd(){ try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch(x) { return null; } }
  function wr(o){ try { localStorage.setItem(KEY, JSON.stringify(o)); } catch(x) {} }
  function gj(u, ttl){
    var q = u + (u.indexOf("?") < 0 ? "?" : "&") + Math.floor(Date.now() / (ttl || 300000));
    return (window.getJSON ? getJSON(q, {ttl: ttl || 300000}) : fetch(q).then(function(r){ if (!r.ok) throw 0; return r.json(); })).catch(function(){ return null; });
  }
  function grid(){ try { return (window.__ezE && __ezE.grid) || []; } catch(x) { return []; } }
  function onHome(){ try { return !window.cur || cur() === "home"; } catch(x) { return true; } }

  /* 지금 상태 한 장 */
  function snap(){
    var G = grid(); if (!G.length || !D.querySelector(".say-head")) return null;
    var s = {t: Date.now(), asof: ASOF, m: {}, q: [], cup: null, cn: CN};
    G.forEach(function(g){ if (g.key === "nasdaq") return; s.m[g.key] = {n: g.key === "sp500" ? "미국" : g.name, sh: g.share, d: g.dist == null ? null : Math.round(g.dist * 10) / 10}; });
    var qb = D.querySelector(".pb-q");
    if (qb) [].forEach.call(qb.querySelectorAll("button, a, li"), function(b){
      var t = (b.textContent || "").replace(/\s+/g, " ").trim(), m = /^\d?\s*(.+?)\s*왜 오늘/.exec(t);
      if (m && s.q.indexOf(m[1]) < 0 && s.q.length < 5) s.q.push(m[1]);
    });
    s.cup = cupNow();
    return s;
  }

  function cupNow(){   // pick.js 요약 「☕ 컵 돌파 1 · 대기 2 · 🪃 바닥 반등 0」(대기·실패는 0이면 안 나옴)
    var el = D.querySelector(".pk-h") || D.getElementById("pickbox"), t = el ? (el.textContent || "") : "";
    if (!/돌파/.test(t)) return null;
    var b = /돌파\s*(\d+)/.exec(t), w = /대기\s*(\d+)/.exec(t), r = /바닥 반등\s*(\d+)/.exec(t);
    if (!b && !/돌파\s*없음/.test(t)) return null;
    return {b: b ? +b[1] : 0, w: w ? +w[1] : 0, r: r ? +r[1] : null};
  }

  /* 비교 — 상태가 바뀐 것만 */
  function diff(a, b){
    var out = [];
    if (a.asof && b.asof && a.asof !== b.asof){ var mm = /\d{4}-(\d\d)-(\d\d)/.exec(b.asof); out.push({k: "or", t: "새 종가 판정" + (mm ? " " + (+mm[1]) + "/" + (+mm[2]) : "")}); }
    Object.keys(b.m).forEach(function(k){
      var x = a.m[k], y = b.m[k]; if (!x) return;
      if (x.sh === 100 && y.sh === 50 && window.__ease && window.__ease.keys && window.__ease.keys[k]) return;   // 🪜 12/22 「절반 먼저」로 화면 숫자만 바뀐 것 — 시장이 바뀐 게 아님
      if (x.sh != null && y.sh != null && x.sh !== y.sh){ out.push({k: "or", t: y.n + " 몫 " + x.sh + "→" + y.sh + "%", w: 3}); return; }
      if (y.sh != null && y.sh >= 100) return;
      if (x.d == null || y.d == null) return;
      if (x.d > 0 && y.d <= 0){ out.push({k: "or", t: y.n + " 선을 넘음", w: 2}); return; }
      if (x.d <= 0 && y.d > 0){ out.push({k: "or", t: y.n + " 선 아래로", w: 2}); return; }
      if (Math.abs(y.d - x.d) >= DIST) out.push({k: "or", t: y.n + " 선까지 " + f1(x.d) + "→" + f1(y.d) + "%", w: 1});
    });
    if (a.q.length && b.q.length){ var nq = b.q.filter(function(q){ return a.q.indexOf(q) < 0; }).length; if (nq) out.push({k: "q", t: "☎️ 질문 " + nq + "개 바뀜"}); }
    if (a.cup && b.cup){
      var c = [];
      if (a.cup.b !== b.cup.b) c.push("돌파 " + a.cup.b + "→" + b.cup.b);
      if (a.cup.w !== b.cup.w) c.push("대기 " + a.cup.w + "→" + b.cup.w);
      if (a.cup.r != null && b.cup.r != null && a.cup.r !== b.cup.r) c.push("바닥 반등 " + a.cup.r + "→" + b.cup.r);
      if (c.length) out.push({k: "pk", t: "👀 컵 " + c.join(" · ")});
    }
    if (a.cn && b.cn){
      var nw = b.cn.filter(function(n){ return a.cn.indexOf(n) < 0; }), gone = a.cn.filter(function(n){ return b.cn.indexOf(n) < 0; });
      if (nw.length) out.push({k: "cn", t: "🇨🇳 새로 돌아섬 " + nw.slice(0, 2).join("·") + (nw.length > 2 ? " 외 " + (nw.length - 2) : "")});
      if (gone.length) out.push({k: "cn", t: "🇨🇳 빠짐 " + gone.slice(0, 2).join("·") + (gone.length > 2 ? " 외 " + (gone.length - 2) : "")});
    }
    // 몫·선 넘음이 먼저, 거리 움직임은 뒤 · 거리 줄은 3개까지만
    var or = out.filter(function(x){ return x.k === "or"; }).sort(function(p, q){ return (q.w || 0) - (p.w || 0); }), rest = out.filter(function(x){ return x.k !== "or"; });
    var far = or.filter(function(x){ return x.w === 1; }); or = or.filter(function(x){ return x.w !== 1; }).concat(far.slice(0, 3));
    if (far.length > 3) or.push({k: "or", t: "선까지 거리 " + (far.length - 3) + "곳 더"});
    return or.concat(rest);
  }

  function ago(t){
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return m + "분 전";
    var h = Math.round(m / 60), d0 = new Date(t), d1 = new Date();
    if (d0.toDateString() === d1.toDateString()) return h + "시간 전";
    var y = new Date(); y.setDate(y.getDate() - 1);
    var hh = d0.getHours() + ":" + ("0" + d0.getMinutes()).slice(-2);
    if (d0.toDateString() === y.toDateString()) return "어제 " + hh;
    return (d0.getMonth() + 1) + "/" + d0.getDate() + " " + hh;
  }

  /* 열 때마다 한 번: 저장된 「지난번」과 비교 */
  function run(){
    if (BUSY) return; var s = snap(); if (!s) return;
    if (s.cn == null && CN == null){ return; }   // 중국 목록을 받은 뒤에
    BUSY = true;
    var st = rd() || {}, prev = null;
    if (st.cur && s.t - st.cur.t >= GAP){ prev = st.cur; }
    else if (st.prev){ prev = st.prev; }
    wr({prev: prev, cur: s});
    if (prev){ DIFF = diff(prev, s); PREV_T = prev.t; } else { DIFF = null; PREV_T = 0; }
    BUSY = false; paint();
    if (!s.cup) [3000, 9000].forEach(function(ms){ setTimeout(function(){   // 👀 요약이 늦게 그려지는 날 — 찾으면 저장본에 채우고 다시 비교
      var o = rd(), c = cupNow(); if (!o || !o.cur || o.cur.cup || !c || o.cur.t !== s.t) return;
      o.cur.cup = c; s.cup = c; wr(o); if (prev){ DIFF = diff(prev, s); paint(); }
    }, ms); });
  }

  function paint(){
    var hd = D.querySelector(".say-head"); if (!hd) return;
    var box = D.getElementById("seen-strip");
    if (!PREV_T || !DIFF){ if (box) box.remove(); mark([]); return; }
    var h;
    if (!DIFF.length) h = '<p class="sn-1"><b>⏱ ' + ago(PREV_T) + ' 본 뒤 그대로 ✓</b><span>안 봐도 돼요</span></p>';
    else h = '<p class="sn-1"><b>⏱ ' + ago(PREV_T) + ' 본 뒤</b><span>바뀐 것 ' + DIFF.length + '개 · 누르면 그 카드로</span></p><div class="sn-cs">' +
      DIFF.map(function(x, i){ return '<button type="button" class="sn-c' + (i >= 5 && !MORE ? ' sn-x' : '') + '" data-sn="' + i + '">' + e(x.t) + '</button>'; }).join("") +
      (DIFF.length > 5 && !MORE ? '<button type="button" class="sn-c sn-more">＋' + (DIFF.length - 5) + '개 더</button>' : '') + '</div>';
    if (!box){ box = D.createElement("div"); box.id = "seen-strip"; box.setAttribute("data-noemo", "1"); }
    if (box.__h !== h){ box.innerHTML = h; box.__h = h; }
    box.className = DIFF.length ? "sn-on" : "sn-ok";
    if (hd.nextSibling !== box) hd.parentNode.insertBefore(box, hd.nextSibling);
    mark(DIFF);
  }
  function tgt(k){
    if (k === "or") return D.querySelector(".pb-or");
    if (k === "q") return D.querySelector(".pb-q");
    if (k === "pk") return D.getElementById("pickbox") || D.querySelector(".pk-h");
    if (k === "cn") return D.querySelector('[data-pbopen="f"]');
    return null;
  }
  function mark(L){
    var ks = {}; L.forEach(function(x){ ks[x.k] = 1; });
    ["or", "q", "pk", "cn"].forEach(function(k){ var el = tgt(k); if (el) el.classList.toggle("sn-dot", !!ks[k]); });
    var en = D.querySelector('#hpgo [data-hpgo="stk"]'); if (en) en.classList.toggle("sn-dot", !!ks.pk);   // 🩹 12/31 👀 카드는 종목 칸에 있어 오늘 칸에선 입구 줄에 점
  }
  D.addEventListener("click", function(ev){
    var b = ev.target.closest && ev.target.closest(".sn-c"); if (!b || !DIFF) return;
    if (b.classList.contains("sn-more")){ ev.preventDefault(); MORE = true; paint(); return; }
    var x = DIFF[+b.getAttribute("data-sn")]; if (!x) return;
    ev.preventDefault();
    if (x.k === "cn" && window.__cnGo){ __cnGo(); return; }
    if (x.k === "q"){ var qb0 = D.querySelector(".pb-q:not(.on) [data-pbopen=\"q\"]"); if (qb0) qb0.click(); }   // 🧹 12/16 ☎️ 질문이 한 줄로 접혀 있으면 펴고 감
    goCard(x.k);
  });
  /* 🩹 12/31 사용자 「바뀐 거 눌렀는데 그쪽으로 안 가」 — 12/02 화면 나누기 뒤 👀 눈여겨볼 종목(#pickbox)은 🔍 종목 칸에만 보임(오늘 칸에선 숨김 = 높이 0).
     숨은 카드의 자리(0)로 스크롤하니 아무 일도 안 일어났음 → 카드가 다른 칸에 있으면 그 칸으로 먼저 옮기고, 실제로 보일 때까지 기다렸다 내려가 반짝.
     끝까지 안 보이면(자료 없음 등) 그 칸 맨 위에 둠 — 「눌렀는데 아무 일도 없음」은 없게. */
  function vis(el){ if (!el || !el.isConnected || !el.offsetParent) return false; var r = el.getBoundingClientRect(); return r.height > 0 && r.width > 0; }
  function headH(){ var h = 0; try { [].forEach.call(D.querySelectorAll("header, #stabbar, .tabs"), function(x){ var c = getComputedStyle(x); if (c.position !== "sticky" && c.position !== "fixed") return; var r = x.getBoundingClientRect(); if (r.height > 0 && r.top <= 2 && r.bottom < 200) h = Math.max(h, r.bottom); }); } catch(x) {} return h; }
  var GO = 0;
  function goCard(k){
    var el = tgt(k), id = ++GO, moved = false; if (!el) return;
    if (!vis(el)){
      try { if (window.__hpFollow) __hpFollow(el); } catch(x) {}
      if (!vis(el) && typeof window.go === "function"){ try { window.go(k === "pk" ? "stk" : "home"); } catch(x) {} }   // 길 안내가 못 찾으면 직접: 👀 는 종목 칸 · 나머지는 오늘 칸
      moved = true;
    }
    var t0 = Date.now(), n = 0;
    (function f(){
      if (id !== GO) return;
      var e2 = tgt(k);
      if (vis(e2)){
        var want = headH() + 12, top = e2.getBoundingClientRect().top;
        if (!n || Math.abs(top - want) > 24) window.scrollTo({top: Math.max(0, top + window.scrollY - want), behavior: (moved || n) ? "auto" : "smooth"});
        if (!n){ e2.classList.add("sn-hi"); setTimeout(function(){ e2.classList.remove("sn-hi"); }, 2200); }
        if (++n < 3) setTimeout(f, n === 1 && !moved ? 700 : 450);   // 카드가 펴지거나 칸을 옮긴 직후엔 늦게 자리 잡음 — 어긋났으면 두 번까지 다시 맞춤
        return;
      }
      if (Date.now() - t0 < 5000) setTimeout(f, 120);
    })();
  }
  window.__seenGo = goCard;

  function loadCN(){
    Promise.all([gj("archive/x/cn_growth.json", 600000), gj("archive/x/pb_today.json", 300000)]).then(function(r){
      var c = r[0]; CN = c && c.rows ? c.rows.filter(function(x){ return x.state === "go"; }).map(function(x){ return x.n; }) : [];
      ASOF = (r[1] && r[1].orders && r[1].orders.asof) || "";
      wait();
    });
  }
  var W = 0;
  function wait(){   // 홈이 다 그려지길 기다렸다가(☎️·👀 늦게 그려짐) 한 번 비교
    clearTimeout(W); var t0 = Date.now();
    (function f(){ if (onHome() && grid().length && D.querySelector(".pb-or") && (D.querySelector(".pb-q") || Date.now() - t0 > 8000)){ setTimeout(run, 1200); return; }
      if (Date.now() - t0 < 30000) W = setTimeout(f, 500); })();
  }
  var tm = 0;
  new MutationObserver(function(){ if (tm) return; tm = setTimeout(function(){ tm = 0; if (DIFF) paint(); }, 200); }).observe(D.documentElement, {childList: true, subtree: true});
  D.addEventListener("visibilitychange", function(){ if (D.visibilityState === "visible"){ var st = rd(); if (st && st.cur && Date.now() - st.cur.t >= GAP) loadCN(); } });
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", loadCN); else loadCN();

  var css = D.createElement("style");
  css.textContent =
    "#seen-strip{margin:8px 0 2px;padding:8px 11px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}" +
    "html[data-hp=mkt] #seen-strip,html[data-hp=stk] #seen-strip{display:none!important}" +   /* 🩹 12/31 띠는 오늘 칸에만 — 시장 칸에도 떠서 누르면 아무 일 없던 것 */
    "#seen-strip.sn-on{border-color:#e0b100;box-shadow:inset 3px 0 0 #e0b100}" +
    "#seen-strip.sn-ok{padding:6px 11px}" +
    ".sn-1{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin:0;line-height:1.4}.sn-1 b{font-size:14px}.sn-1 span{font-size:12px;color:var(--sub)}" +
    ".sn-ok .sn-1 b{color:#1f9d63}.sn-x{display:none}" +
    ".sn-cs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}" +
    ".sn-c{padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--txt,inherit);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".sn-dot{position:relative}.sn-dot::after{content:'';position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:50%;background:#e0b100;box-shadow:0 0 0 2px var(--bg,#000);pointer-events:none}" +
    ".sn-hi{outline:2px solid #e0b100;outline-offset:2px;transition:outline-color .4s}";
  D.head.appendChild(css);
})();
