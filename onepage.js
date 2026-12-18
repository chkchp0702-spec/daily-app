/* 📨 고객에게 보내기 — 한 장 (10/28 사용자 「동료 PB」 ② · 09:57 「CH Investing 지우고 · 내용 조합·압축 · 그림 · 심플」)
   🏠·🌐 → 지금(오늘) 시장 한 장 · 💼 → 오늘의 자산배분 한 장 · 🏦·🎯·📦 → 펼친 상품 한 장.
   화면 캡처가 아니라 앱 자료(실시간 시세·국면·배분·과거 재생)를 골라 캔버스에 새로 그림(1080×1350 PNG):
   숫자 타일 · 업종 막대 · 배분 막대 · 성과 선 · 만기 시간표 · ELS 계단 · 수익률 막대. 앱 이름은 넣지 않음(PB 이름만). 🔒 사모 라인업은 절대 안 들어감. */
(function(){
  var TABS = {home: "시장", market: "시장", sector: "시장", prob: "시장", port: "포트", score: "포트", whale: "신호", cup: "신호", gap: "신호", screen: "신호", sigmore: "신호", bond: "상품", els: "상품", fund: "상품", feed: "피드", onepager: "종목"};
  var SCREENS = {};   // 화면 키 → 한 장 만들기 (아래에서 채움)
  var RAWM = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/";
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(x) {} return null; }
  function strip(t){ return String(t || "").replace(/<br\s*\/?>/gi, " ｜ ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim(); }
  function kst(){ return new Date(Date.now() + 9 * 3600e3); }
  function today(){ return kst().toISOString().slice(0, 10); }
  function md(s){ return s ? String(s).slice(5, 10).replace("-", "/") : ""; }
  function toast(m){ var d = document.createElement("div"); d.className = "ch-toast"; d.textContent = m; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 2600); }
  function gj(u){ return (window.getJSON ? getJSON(u, {ttl: 600000}) : fetch(u).then(function(r){ return r.json(); })).catch(function(){ return null; }); }
  function q(){ return "?" + Math.floor(Date.now() / 300000); }
  function pbname(){ var n = ls("pbname"); if (n != null) return n; n = prompt("한 장 위에 넣을 내 이름 (예: 김OO PB · 비워도 돼요)", "") || ""; ls("pbname", n.trim().slice(0, 30)); return ls("pbname") || ""; }
  /* 💌 11/12 사용자 「오늘의 한 장 고객에게 보낼 때 고객 이름 넣는 칸 — 나만을 위해 보냈다는 생각이 들게」
     보내기 창마다 「받는 분」 칸 · 비우면 예전 그대로 · 한 번 보낸 뒤엔 비워짐(다른 고객에게 잘못 가지 않게) · 최근 이름 8개는 칩으로 한 번에 */
  var CLIENT = "";
  function cliLab(){ var c = String(CLIENT || "").replace(/\s+/g, " ").trim(); if (!c) return ""; return /님$/.test(c) ? c : c + " 고객님"; }
  function cliRecent(){ try { var a = JSON.parse(ls("op_clients") || "[]"); return Array.isArray(a) ? a.filter(function(x){ return typeof x === "string" && x; }).slice(0, 8) : []; } catch(x){ return []; } }
  function cliSave(){ var c = String(CLIENT || "").trim(); if (!c) return; var a = cliRecent().filter(function(x){ return x !== c; }); a.unshift(c); ls("op_clients", JSON.stringify(a.slice(0, 8))); }
  function cliDone(){ cliSave(); CLIENT = ""; }
  function cliHTML(){ var e = function(t){ return String(t).replace(/[&<>"]/g, ""); }, R = cliRecent();
    return '<label class="opc-n opc-cl">💌 받는 분 <input id="opccl" maxlength="20" placeholder="고객 이름 (예: 홍길동 · 비워도 돼요)" autocomplete="off"></label>' +
      (R.length ? '<div class="opc-rc">' + R.map(function(n){ return '<button type="button" data-cl="' + e(n) + '">' + e(n) + '</button>'; }).join("") + '</div>' : '') +
      '<p class="opc-tip">이름을 넣으면 한 장 맨 위에 「○○ 고객님께」로 들어가요</p>'; }
  function cliBind(box){ CLIENT = ""; var I = box.querySelector("#opccl"); if (!I) return;
    I.addEventListener("input", function(){ CLIENT = I.value.trim().slice(0, 20); [].forEach.call(box.querySelectorAll("[data-cl]"), function(b){ b.classList.toggle("on", b.dataset.cl === CLIENT); }); });
    box.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-cl]"); if (!b) return; ev.stopPropagation(); var on = CLIENT !== b.dataset.cl; I.value = on ? b.dataset.cl : ""; I.dispatchEvent(new Event("input")); }, true); }
  // 캔버스 맨 위 한 줄 — 왼쪽 「○○ 고객님께」 · 오른쪽 날짜·보내는 사람 (넘치면 글자를 줄임)
  function headLine(g, name, y, cL, cR, cN){
    var d = kst(), ds = d.getUTCFullYear() + "년 " + (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 (" + "일월화수목금토"[d.getUTCDay()] + ")", cl = cliLab();
    if (!cl){ g.fillStyle = cL; font(g, 600, 24); g.fillText(ds, MX, y); if (name){ g.textAlign = "right"; g.fillStyle = cN || cL; font(g, 700, 24); g.fillText(name, W - MX, y); g.textAlign = "left"; } return; }
    var L = "💌 " + cl + "께", Rt = ds.replace(/^\d+년 /, "") + (name ? " · " + name + " 드림" : ""), fs = 30, fr = 22;
    for (var k = 0; k < 8; k++){ font(g, 800, fs); var lw = g.measureText(L).width; font(g, 600, fr); var rw = g.measureText(Rt).width; if (lw + rw + 28 <= CW) break; if (fs > 24) fs -= 2; else if (fr > 17) fr -= 1; else break; }
    g.fillStyle = cR; font(g, 800, fs); g.fillText(L, MX, y + 2);
    g.textAlign = "right"; g.fillStyle = cN || cL; font(g, 600, fr); g.fillText(Rt, W - MX, y); g.textAlign = "left";
  }
  function pct(v, d){ return v == null || isNaN(v) ? "–" : __sg(v, d == null ? 1 : d, "−") + "%"; }
  function cur(){ return (typeof window.cur !== "undefined" && window.cur) || ""; }
  function latest(cat){ var L = (window.M && M.cats && M.cats[cat]) || []; return L.length ? L[0] : null; }
  function yrs(mat){ var t = (new Date(mat + "T00:00:00Z") - kst()) / 365.25 / 864e5; return t > 0 ? t : 0; }
  function num(s){ var m = /[−\-]?\d+(\.\d+)?/.exec(String(s || "").replace("−", "-")); return m ? +m[0] : null; }

  /* ───────────── 내용 ───────────── */
  // 🌐 시장: 숫자 타일(코스피·코스닥·오른 종목·S&P 선물) + 업종 막대 + 국면 칩 + 할 말 3줄 + 오늘 일정 + 배분 한 줄
  function kospiHist(){   // 최근 25거래일 코스피 종가 (port_px) — 한 달 흐름 선
    return gj("archive/x/port_px/index.json" + q()).then(function(ix){ var a = ix && ix.assets && ix.assets.KOSPI; if (!a) return null;
      return gj("archive/x/port_px/" + a.f + "?" + String(a.at || "").replace(/\D/g, "")).then(function(j){ if (!j || !j.dd) return null; var c = j.c.slice(-25).map(Number); return c; }); }).catch(function(){ return null; });
  }
  // 🌐 시장 한 장 — 고객이 한눈에: 코스피 큰 숫자+오늘 흐름+한 달 흐름 · 세계 시장 타일 · 업종 열지도 · 시장 온도(오른 종목) · 테마 · 환율·유가·금 · 일정 · 자산배분
  function mkMarket(){
    var it = latest("market");
    return Promise.all([window.__pbbrief ? __pbbrief() : null, gj("archive/x/live_kr.json" + q()), gj("archive/x/live_us_pre.json" + q()), it ? gj(file("market", it.id, "data.json")) : null, gj(RAWM + "ledger/ledger.json"), kospiHist(), gj("archive/x/wl_live.json" + q()), gj(RAWM + "market/bear.json" + q()), gj(RAWM + "market/say.json" + q())]).then(function(r){
      var PB = r[0], L = r[1], U = r[2], D = r[3] || {}, LG = r[4], KH = r[5], WLJ = r[6], BR = r[7], SY = r[8];
      var live = !!(L && L.date === today() && L.index && L.index.length), liveMode = !!(PB && PB.mode === "장중" && live);
      var ix = {}; (live ? L.index : []).forEach(function(x){ ix[x.name] = x; });
      var ks = ix["코스피"] || {}, kq = ix["코스닥"] || {};
      var snaps = live ? (L.snaps || []).map(function(x){ return {t: x[0], k: x[3], q: x[4]}; }) : [];
      var hero = live ? {name: "코스피", last: ks.last, chg: ks.chg, sub: "코스닥 " + pct(kq.chg) + (kq.last ? " · " + Math.round(kq.last).toLocaleString() : ""), intra: snaps.length >= 3 ? snaps : null, hist: KH, t: L.t} : null;
      var fut = U && U.date === today() ? (U.fut || []) : [], mac = U && U.date === today() ? (U.macro || []) : [], wd = U && U.date === today() ? (U.world || []) : [];
      var F = function(arr, nm){ return arr.filter(function(f){ return f.name === nm; })[0]; };
      var world = [];
      var es = F(fut, "S&P500 선물"), nq = F(fut, "나스닥100 선물");
      if (es) world.push({f: "🇺🇸", n: "미국 선물", v: es.chg, s: nq ? "나스닥 " + pct(nq.chg) : ""});
      [["🇯🇵", "닛케이225", "일본"], ["🇭🇰", "항셍", "홍콩"], ["🇨🇳", "상해종합", "중국"], ["🇪🇺", "유로스톡스50", "유럽"], ["🇮🇳", "인도 니프티", "인도"]].forEach(function(w){ var x = F(wd, w[1]); if (x && world.length < 6) world.push({f: w[0], n: w[2] + (x.st === "prev" ? " · 전일" : ""), v: x.chg}); });
      var heat = live ? (L.sectors || []).filter(function(x){ return x.n >= 5; }).map(function(x){ var nm = x.name.replace(/\(.*?\)/g, ""); if (nm.length > 6) nm = nm.split("·")[0]; return {n: nm.slice(0, 7), ic: x.icon || "", v: x.r}; }) : [];
      var gauge = live && L.total ? {up: L.up, down: L.down, flat: L.flat, total: L.total, lu: L.limit_up || 0, ld: L.limit_dn || 0} : null;
      var themes = live ? (L.themes || []).slice(0, 3).map(function(t){ return {n: t.name.replace(/\(.*?\)/g, "").slice(0, 10), v: t.r, s: (t.lead || []).slice(0, 3).map(function(x){ return x.n; }).join(" · ")}; }) : [];
      var k2 = [];
      [["원/달러", "원/달러"], ["WTI", "유가 WTI"], ["금", "금"], ["미 10년물 국채 선물", "미 10년 국채"]].forEach(function(w){ var x = F(mac, w[0]);
        if (w[0] === "원/달러"){   // 💱 환율은 「1,331원 ▲2.3원」 — % 아니라 원으로 · wl_live 10분마다 값
          var fx = WLJ && WLJ.fx && WLJ.fx.t && WLJ.fx.t.slice(0, 10) === today() ? WLJ.fx : x ? {p: x.last, prev: x.chg != null ? x.last / (1 + x.chg / 100) : null, t: ""} : null;
          if (fx && fx.p){ var dw = fx.prev ? fx.p - fx.prev : null; k2.push({l: "원/달러" + (fx.t ? " " + fx.t.slice(11, 16) : ""), v: (Math.round(fx.p * 10) / 10).toLocaleString() + "원", neutral: true, s: dw == null ? "" : (dw > 0 ? "▲" : dw < 0 ? "▼" : "") + Math.abs(dw).toFixed(1) + "원"}); }
          return; }
        if (x) k2.push({l: w[1], v: pct(x.chg)}); });
      var reg = (PB && PB.regime) || "";
      var chips = reg ? reg.split("·").map(function(x){ return x.trim(); }).filter(Boolean) : [];
      var ev = (PB && PB.events) || [];
      var al = (LG && LG.allocation || []).filter(function(a){ return a.pct > 0; });
      if (!al.length) (D.allocation_seen || []).forEach(function(a, i){ var m = /([\d.]+)/.exec(a.verdict || ""); if (m && +m[1] > 0) al.push({name: ["S&P500", "나스닥100", "금", "현금"][i] || "", pct: +m[1]}); });
      var lab = live ? (L.t || "") + " 장중" : (PB && PB.label) || (md(D.date) + " 아침");
      var top2 = heat.slice().sort(function(a, b){ return b.v - a.v; }).slice(0, 2).map(function(x){ return x.n; }).join("·");
      var word = !live ? "" : ks.chg >= 3 ? "급등" : ks.chg >= 1 ? "강세" : ks.chg > -1 ? "보합" : ks.chg > -3 ? "약세" : "급락";
      var head = live ? "코스피 " + pct(ks.chg) + " " + word + (top2 ? " · " + top2 + " 주도" : "") + (gauge ? " · 종목 " + Math.round(gauge.up / gauge.total * 100) + "% 상승" : "") : (D.one_liner ? strip(D.one_liner).split(" — ")[0].slice(0, 44) : "");
      // 오늘 핵심 3줄 (업종 · 세계 · 앞으로)
      var key = [], hs = heat.slice().sort(function(a, b){ return b.v - a.v; });
      if (live && hs.length){ var big = ks.chg >= 0 ? hs : hs.slice().reverse(); key.push([ks.chg >= 0 ? "🚀" : "🧊", big.slice(0, 2).map(function(x){ return x.n + " " + pct(x.v); }).join(" · ") + (ks.chg >= 0 ? "가 끌어올린 날" : "가 끌어내린 날")]); }
      if (world.length){ var upN = world.filter(function(w){ return w.v > 0; }).length; key.push(["🌏", (upN === world.length ? "세계 증시 모두 올라요" : upN === 0 ? "세계 증시 모두 내려요" : "세계 증시 " + world.length + "곳 중 " + upN + "곳 상승") + " — " + world.slice(0, 2).map(function(w){ return w.n.replace(" · 전일", "") + " " + pct(w.v); }).join(" · ")]); }
      var wl0 = PB && PB.advice ? liveWatch(PB.advice.watch) : []; if (wl0[0]) key.push(["📅", wl0[0][0] + " " + wl0[0][1]]);
      else if (gauge) key.push(["🌡️", "종목 " + Math.round(gauge.up / gauge.total * 100) + "%가 올랐어요 · 상한가 " + gauge.lu]);
      try { if (window.__flowJ){ var R_ = (__flowJ.mkt || {}).KOSPI || [], r_ = R_[0]; if (r_ && r_.f != null){ var U_ = Math.abs(r_.f) > 1e6 ? 1e8 : 1, w_ = function(v){ v /= U_; var a = Math.abs(v); return (v >= 0 ? "+" : "−") + (a >= 10000 ? (a / 10000).toFixed(1) + "조" : Math.round(a).toLocaleString() + "억"); };
        var fl_ = ["🧲", "외국인 " + w_(r_.f) + " · 기관 " + w_(r_.i) + " · 개인 " + w_(r_.p) + " (코스피 " + Number(r_.d.slice(5, 7)) + "/" + Number(r_.d.slice(8)) + ")"];   // 🧲 11/10 #3 수급 한 줄
        if (key.length >= 3 && key[2][0] === "🌡️") key[2] = fl_; else if (key.length < 3) key.push(fl_); else key.splice(2, 0, fl_); key = key.slice(0, 3); } } } catch(x) {}
      var stars = live ? (L.value || []).slice(0, 5).map(function(x){ return {n: x.n, p: x.p, r: x.r, v: x.v}; }) : null;
      var adv = PB && PB.advice && PB.asof && PB.asof.slice(0, 10) === today() ? Object.assign({}, PB.advice, {watch: liveWatch(PB.advice.watch)}) : null;
      if (adv && live && ks.chg != null) adv.read = String(adv.read).replace(/(코스피[가는]? (?:오늘(?:도)? )?)[+−\-]?\d+(\.\d+)?%/, "$1" + pct(ks.chg));   // 매시간 글 ↔ 지금 숫자 맞춤
      // 🧊 11/09 ④ 하락장 판정을 고객 한 장에도 — 코스피가 하락장·조정이면 「주식 비중 그대로」 대신 계기판 권고를 먼저 (S&P 200일선만 보던 것)
      var bk = BR && (BR.markets || []).filter(function(m){ return m.key === "kospi"; })[0], bearN = null;
      if (bk && (bk.state === "🐻" || bk.state === "🟡")){
        bearN = {h: (bk.state === "🐻" ? "🐻 코스피 하락장" : "🟡 코스피 조정") + " · 고점보다 " + pct(bk.dd), t: String(bk.advice || BR.lead || "").replace(/^코스피 (하락장|조정)\s*—\s*/, ""), tone: "warn", max: 3};
        var kq_ = (BR.markets || []).filter(function(m){ return m.key === "kosdaq"; })[0];
        if (bk.analog) bearN.t = "코스피는 주식 " + bk.analog.stock + "% — " + bk.analog.next + (kq_ && kq_.analog ? " · 코스닥은 주식 " + kq_.analog.stock + "% — " + kq_.analog.next : "") + " (지금 장과 닮았던 과거 12번에서 가장 나았던 방식)";
        var on_ = bk.analog ? 0 : (bk.checks || []).filter(function(c){ return c.on && (c.use == null || c.use); }).length;   // 🌱 11/09 시장별 다시 사기 규칙(rule)
        if (bk.analog || (bk.rule && !bk.nuse)){} else if (bk.checks && bk.checks.length) bearN.t += " · 다시 사는 조건 " + on_ + "/" + (bk.nuse || bk.checks.length) + "개 켜짐";
        var sp_ = (BR.markets || []).filter(function(m){ return m.key === "sp500"; })[0];   // 🧭 11/10 결론 통일 — 해외 ETF 포트는 S&P500 판정을 따름
        // 🩹 12/18 낙폭 딱지(🟢)만 보고 「정상 → 배분 그대로」라고 쓰던 것 → 홈과 같은 판정(say.json us 주식 몫 · 조건). 없으면 계기판 analog, 둘 다 없으면 아무 말도 안 함
        var uS = SY && SY.us && SY.us.share != null ? {s: SY.us.share, c: SY.us.cond} : sp_ && sp_.analog && sp_.analog.stock != null ? {s: sp_.analog.stock, c: sp_.analog.next} : null;
        if (uS) bearN.t += " | 🌏 해외 주식(포트)은 S&P500 규칙 — 주식 " + uS.s + "%" + (uS.s < 100 && uS.c ? " · " + uS.c : "");
        bearN.max = 6;
        if (adv && adv.plan) adv.plan = adv.plan.filter(function(x){ return !/상승 추세|비중을 그대로/.test(x); });
      }
      // 🧊 11/09 ⑰ 「다음에 볼 것」 한 줄 — 오늘이 아닌 가장 가까운 일정 → 고객이 다음 한 장을 기다리게
      var nx_ = adv && (adv.watch || []).filter(function(w){ return w[0] !== "오늘"; })[0], nextN = nx_ ? {h: "👀 다음에 볼 것", t: nx_[0] + " — " + String(nx_[1]).split(" · ")[0], tone: "dark", max: 2} : null;
      var rebN = window.__rebNote && live ? __rebNote(BR, ks.chg) : null;   // 📨 11/10 A11/10-1 이번 하락장 반등 날 기록 (반등 날에만 · ux1110.js)
      return {kind: "market", bear: bearN, reb: rebN, next: nextN, title: liveMode ? "지금 시장 한 장" : "오늘 시장 한 장", sub: lab + (head ? " · " + head : ""), label: lab, key: key.length >= 2 ? key : null, stars: stars && stars.length >= 3 ? stars : null,
        advice: adv,
        hero: hero, world: world.length ? world : null, heat: heat.length >= 8 ? heat : null, gauge: gauge, chips: chips, events: ev,
        themes: themes.length ? {title: "오늘 뜨는 테마 — 대장주", items: themes} : null, kpis2: k2.slice(0, 4),
        alloc: al.length ? al.map(function(a){ return {n: a.name.replace(" 코어", ""), pct: a.pct}; }) : null,
        note: liveMode ? "장중 시세는 10~15분 늦을 수 있어요" : null};
    });
  }
  // 💼 포트: 배분 막대(큰) + 국면 + 성과 선(배분 vs S&P) + 담는 상품
  function mkPort(){
    var it = latest("market");
    return Promise.all([gj(RAWM + "ledger/ledger.json"), gj(RAWM + "market/home.json"), it ? gj(file("market", it.id, "data.json")) : null]).then(function(r){
      var LG = r[0], H = r[1], D = r[2] || {};
      var al = (LG && LG.allocation || []).filter(function(a){ return a.pct > 0; });
      if (!al.length){ var NM = ["S&P500 코어", "나스닥100 코어", "금", "현금·단기채"], IN = ["TIGER 미국S&P500 360750", "TIGER 미국나스닥100 133690", "TIGER KRX금현물 0072R0", "TIGER CD금리 499660"];
        (D.allocation_seen || []).forEach(function(a, i){ var m = /([\d.]+)/.exec(a.verdict || ""); if (m && +m[1] > 0) al.push({name: NM[i] || "", pct: +m[1], instruments: IN[i] || ""}); }); }
      if (!al.length) return null;
      var P = (H && H.port) || {}, nav = null, spy = null;
      try { nav = typeof P.nav === "string" ? JSON.parse(P.nav) : P.nav; spy = typeof P.spy_line === "string" ? JSON.parse(P.spy_line) : P.spy_line; } catch(x) {}
      var badge = D.decision && D.decision.badges ? strip(D.decision.badges[0]) : "";
      var why = (D.allocation_seen || []).map(function(a, i){ return {n: ["S&P500", "나스닥100", "금", "현금"][i] || "", s: strip(a.seen), v: strip(a.verdict)}; }).filter(function(x){ return x.s; });
      var sch = (D.schedule || []).slice(0, 3).map(function(x){ return {n: strip(x.when), s: strip(x.what)}; });
      return {kind: "port", title: "오늘의 자산배분 제안", why: why.length ? {title: "오늘 국면 근거 — 본 것 → 판정", items: why} : null, sched: sch.length ? {title: "앞으로 볼 일정", items: sch} : null, sub: (P.asof ? md(P.asof) + " 기준 · " : "") + "지수 ETF 뼈대 · 레버리지 없음",
        chips: badge ? [badge] : [], alloc: al.map(function(a){ return {n: a.name.replace(" 코어", ""), pct: a.pct, s: a.sleeve ? "업종 ETF 묶음 — 리포트의 섹터 판단대로" : strip(a.instruments).split("/")[0].trim()}; }),
        line: nav && spy && nav.length > 3 ? {a: nav, b: spy, la: "이 배분", lb: "S&P500", from: md(P.start)} : null,
        kpis: P.start ? [{l: md(P.start) + "부터 이 배분", v: pct(P.base)}, {l: "같은 기간 S&P500", v: pct(P.spy)}] : [],
        bullets: ["주식의 80%는 미국 대표 지수(S&P500·나스닥100) ETF, 20%는 리포트가 고른 업종 ETF로 담아요", "시장이 꺾이면(S&P500이 200일 평균 아래) 주식을 줄이고 금·현금을 늘려요 · 레버리지 없음"],
        note: "시장 국면(S&P500 200일선)에 따라 비중이 바뀌는 규칙 · 개별 종목 추천 아님"};
    });
  }
  function selected(){ var row = document.querySelector("#pdroot .pd-tap.on"); if (!row || !window.__pdObj) return null; var R = __pdObj(row.dataset.x); return R && R.o ? R : null; }
  function mkProduct(R){
    var k = R.k, o = R.o;
    if (k === "pv" || k === "pvl" || (o && o.pv === true)) return Promise.resolve({refuse: "사내 사모 라인업은 고객용 한 장에 넣지 않아요"});
    if (k === "krw"){
      var y = yrs(o.mat), A = 1000;
      var kp = [{l: "세후 수익률 (연)", v: o.after != null ? o.after.toFixed(2) + "%" : "–", big: true}, {l: "예금으로 치면", v: o.bank != null ? o.bank.toFixed(2) + "%" : "–", neutral: true}, {l: "표면금리", v: o.cpn != null ? o.cpn + "%" : "–", neutral: true}];
      var tiles = [{l: "1,000만원 넣으면", v: o.after != null ? "약 " + Math.round(A * o.after / 100 * y).toLocaleString() + "만원" : "–", s: "만기까지 세후 이자 합 (대략)"}, {l: "한 해 세후 이자", v: o.after != null ? "약 " + Math.round(A * o.after / 100) + "만원" : "–", s: o.freq ? "한 번에 약 " + Math.round(A * (o.cpn || 0) / 100 / (12 / o.freq) * 0.846) + "만원씩" : ""}, {l: "이자 받는 주기", v: o.freq ? o.freq + "개월마다" : (o.ctype || "–"), s: o.redeem || "만기일시상환"}];
      var RK = {"매우낮은위험": 1, "낮은위험": 2, "보통위험": 3, "다소높은위험": 4, "높은위험": 5, "매우높은위험": 6};
      return gj("archive/x/products.json" + q()).then(function(PD){
        var same = ((PD && PD.krw) || []).filter(function(b){ return b.kind === o.kind && b.after != null; }).sort(function(a, b){ return b.after - a.after; });
        var rank = same.findIndex(function(b){ return b.code === o.code; }), med = same.length ? same[Math.floor(same.length / 2)].after : null;
        var cmp = same.length >= 3 ? {title: "같은 종류(" + o.kind + ") 세후 수익률 — 이 채권은 " + (rank + 1) + "위 / " + same.length + "개", items: [{n: "이 채권", v: o.after}, {n: "같은 종류 중간값", v: med}, {n: "같은 종류 최고", v: same[0].after}, {n: "같은 종류 최저", v: same[same.length - 1].after}], plain: true} : null;
        return {kind: "bond", title: o.name, sub: "원화 채권 · " + o.kind + (o.risk ? " · " + o.risk : "") + (o.issue ? " · 발행 " + o.issue.slice(0, 7).replace("-", ".") : ""), kpis: kp, tiles: tiles, risk: RK[o.risk] || null, riskTitle: "위험 등급 (" + (o.risk || "") + ")",
          timeline: {from: today(), to: o.mat, freq: o.freq, label: y < 1 ? "만기까지 " + Math.round(y * 12) + "개월" : "만기까지 " + y.toFixed(1) + "년"}, cmp: cmp,
          bullets: [o.kind === "국채" ? "대한민국 정부가 갚는 채권이라 부도 걱정은 거의 없어요" : o.kind === "공사채·지방채" ? "공기업·지자체가 발행 — 사실상 정부가 뒤에 있어요" : o.kind === "신종·후순위" ? "은행·금융사가 발행 — 이자가 높은 대신 갚는 순서가 뒤예요" : "회사가 발행한 채권 — 회사가 갚을 힘(신용등급)이 핵심이에요",
            (o.freq ? "이자는 " + o.freq + "개월마다 통장으로, 원금은 만기에 돌려받아요" : "이자와 원금을 만기에 한 번에 받아요"), "「예금으로 치면」은 같은 돈을 예금에 넣었을 때 필요한 세전 금리예요", "중간에 팔 수도 있어요 — 그날 시장 가격으로"],
          note: "세후 수익률은 매수 시점 가격 기준 · 중도 매도 시 가격이 바뀔 수 있어요"};
      });
    }
    if (k === "ust" || k === "aud" || k === "brl"){
      var y2 = yrs(o.mat);
      return Promise.resolve({kind: "bond", title: o.name, sub: (o.kind || "해외 국채") + " · " + (o.cur || ""), kpis: [{l: "만기수익률 (연 · " + (o.cur || "") + ")", v: o.ytm != null ? o.ytm + "%" : "–", big: true}, {l: "표면금리", v: o.cpn != null ? o.cpn + "%" : "–", neutral: true}],
        timeline: {from: today(), to: o.mat, freq: 6, label: "만기까지 " + y2.toFixed(1) + "년"}, bullets: ["원화로 바꾸면 환율만큼 더하거나 빠져요"], note: "환율 변동에 따라 원화 수익이 달라져요"});
    }
    if (k === "els"){
      var bars = (String(o.desc || "").split("(")[0].match(/\d+/g) || []).map(Number), ua = String(o.ua || "").split(/,\s*/).filter(Boolean);
      return gj("archive/x/els_replay.json" + q()).then(function(Rp){
        var key = Rp && Rp.by_id && Rp.by_id[o.isin], st = key && Rp.stats && Rp.stats[key];
        var C = {kind: "els", title: o.n, sub: (o.t || "ELS") + " · " + (o.kind || "") + " · 만기 " + (o.mat || "") + " · " + (o.cyc || "") + "마다 평가", chips: ua,
          kpis: [{l: "연 수익률 (조건 충족 시)", v: o.cpn != null ? o.cpn + "%" : "–", big: true}, {l: "낙인(KI)", v: o.ki != null ? o.ki + "%" : (o.pp >= 100 ? "원금지급형" : "없음"), neutral: true}, {l: "청약 마감", v: o.e ? md(o.e) : "–", neutral: true}],
          steps: bars.length ? {bars: bars, ki: o.ki} : null, note: "조건 미충족 시 원금 손실 가능 · 과거 계산은 미래를 보장하지 않아요"};
        var cycM = parseInt(o.cyc) || 6, bar0 = bars[0], barL = bars[bars.length - 1];
        C.bullets = [cycM + "개월마다 평가 — 기초자산 모두가 처음 가격의 " + bar0 + "% 위면 연 " + (o.cpn != null ? o.cpn : "–") + "% 쿠폰과 함께 상환",
          o.ki != null ? "만기까지 한 번도 " + o.ki + "%(낙인) 아래로 안 가면 마지막 평가는 " + barL + "%만 넘어도 상환" : "만기 평가는 " + barL + "% — 못 넘으면 그만큼 손실",
          "가장 많이 빠진 기초자산 하나가 기준 — 두세 개 중 하나만 무너져도 조건 미충족"];
        if (st && st.n && st.k){ C.prob = {k: st.k, n: st.n};
          var worst = st.worst ? Object.keys(st.worst).sort(function(a, b){ return st.worst[b] - st.worst[a]; })[0] : null;
          C.tiles = [{l: "손실로 끝난 경우", v: (st.loss != null ? st.loss.toFixed(1) : "–") + "%", s: st.loss_avg != null ? "평균 " + st.loss_avg.toFixed(0) + "% · 최악 " + (st.loss_worst || 0).toFixed(0) + "%" : "손실 사례 없음"},
            {l: "1년 안 상환", v: Math.round(st.k[Math.min(st.k.length - 1, Math.max(0, Math.round(12 / cycM) - 1))]) + "%", s: st.from + "년~ " + st.n.toLocaleString() + "번 재생"},
            {l: "발목 잡은 기초자산", v: worst ? worst.slice(0, 8) : "–", s: worst ? "손실 사례의 " + st.worst[worst] + "%" : ""}]; }
        return C;
      });
    }
    if (k === "fund"){
      var rr_ = [["1개월", o.m1], ["3개월", o.m3], ["6개월", o.m6], ["1년", o.y1], ["3년", o.y3], ["5년", o.y5]].filter(function(x){ return x[1] != null; });
      return gj("archive/x/products.json" + q()).then(function(PD){
        var same = ((PD && PD.funds) || []).filter(function(f){ return f.t === o.t && f.y1 != null; }).sort(function(a, b){ return b.y1 - a.y1; });
        var rank = same.findIndex(function(f){ return f.c === o.c; });
        var since = o.est ? String(o.est).replace(/(\d{4})(\d{2})(\d{2})/, "$1.$2") : "";
        return {kind: "fund", title: o.n, sub: (o.co || "") + " · " + (o.t || "") + (o.st ? " · " + o.st : "") + (since ? " · 설정 " + since : ""), chips: o.rk ? ["위험 " + o.rk + "등급 (1 높음 ~ 6 낮음)"] : [],
          kpis: [{l: "1년 수익률", v: pct(o.y1), big: true}, {l: "총보수 (연)", v: o.fee != null ? o.fee + "%" : "–", neutral: true}, {l: "선취 수수료", v: o.sfee ? o.sfee + "%" : "없음", neutral: true}],
          tiles: rank >= 0 ? [{l: (o.t || "같은 유형") + " " + same.length + "개 중", v: (rank + 1) + "위", s: "1년 수익률 기준"}, {l: "같은 유형 가운데", v: pct(same[Math.floor(same.length / 2)].y1), s: "1년 수익률 중간값"}] : null,
          risk: o.rk ? +o.rk : null,
          bars: rr_.length ? {title: "기간별 수익률 (보수 차감 후)", items: rr_.map(function(x){ return {n: x[0], v: x[1]}; })} : null,
          bullets: [/채권/.test(o.t || "") ? "채권에 투자해 이자를 쌓는 펀드 — 금리가 오르면 잠깐 흔들릴 수 있어요" : /주식/.test(o.t || "") ? (/해외/.test(o.t) ? "해외 주식에 투자하는 펀드 — 시장과 환율에 따라 움직여요" : "주식에 투자하는 펀드 — 시장이 빠지면 같이 빠져요") : "여러 자산에 나눠 투자하는 펀드예요", "수익률은 보수를 뺀 뒤 숫자예요 · 환매는 보통 며칠 걸려요"],
          note: "기준일 " + (o.d ? String(o.d).replace(/(\d{4})(\d{2})(\d{2})/, "$1.$2.$3") : "") + " · 과거 성과는 미래 수익을 보장하지 않아요"};
      });
    }
    return Promise.resolve(null);
  }

  /* ───────────── 그리기 ───────────── */
  var W = 1080, H = 1620, MX = 60, CW = W - MX * 2;   // 시장 한 장은 1920 (코멘트까지)
  var INK = "#141414", SUB = "#6a6f7a", MUT = "#9aa0ab", LINE = "#e6e8ec", UP = "#d6453d", DN = "#2f6fdd", ACC = "#1f2d4d", BG = "#f7f7f5", TILE = "#ffffff";
  var F = '-apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
  // 10/28 「숫자표기 세자리수마다 ,」 — 한 장에 그리는 모든 글자에서 4자리 이상 숫자에 쉼표 (연도·코드·시각·날짜는 그대로)
  function commaTxt(t){
    t = String(t);
    return t.replace(/(^|[^\d.,:\/\-A-Za-z])(\d{4,})(?=(\.\d+)?)(?![\d]|년|\.K|\.T|\.S|\.H|\))/g, function(m, pre, n, dec, off){
      var after = t.charAt(off + m.length);
      if (/^(19|20)\d\d$/.test(n) || /^0/.test(n) || after === "-" || /[-)]$/.test(pre) || /[A-Za-z]/.test(after) || (n.length === 6 && !/[원억조만%배개주달명]/.test(after))) return m;   // 연도·종목코드(360750·0072R0)는 그대로
      return pre + n.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    });
  }
  function ctx2d(c){
    var g = c.getContext("2d"), ft = g.fillText.bind(g), mt = g.measureText.bind(g);
    g.fillText = function(t, x, y, w){ return w === undefined ? ft(commaTxt(t), x, y) : ft(commaTxt(t), x, y, w); };
    g.measureText = function(t){ return mt(commaTxt(t)); };
    return g;
  }
  function font(g, w, s){ g.font = w + " " + s + "px " + F; }
  function rr(g, x, y, w, h, r, fill){ g.fillStyle = fill; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); }
  function cls(v){ var n = typeof v === "number" ? v : num(v); return n == null || n === 0 ? INK : n > 0 ? UP : DN; }
  function wrap(g, text, x, y, w, lh, max){
    var out = [], line = "", ch = String(text).split("");
    for (var i = 0; i < ch.length; i++){ var t = line + ch[i]; if (g.measureText(t).width > w && line){ var sp = line.lastIndexOf(" "); if (sp > line.length * 0.45 && ch[i] !== " "){ out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch[i]; } else { out.push(line); line = ch[i] === " " ? "" : ch[i]; } } else line = t; }   // 낱말 중간에서 안 끊기게(띄어쓰기에서)
    if (line) out.push(line);
    if (out.length > (max || 3)){ out = out.slice(0, max || 3); out[out.length - 1] = out[out.length - 1].replace(/.{2}$/, "…"); }
    out.forEach(function(l, i){ g.fillText(l, x, y + i * lh); });
    return out.length * lh;
  }
  function nLines(g, text, w, max){ var n = 0, line = "", ch = String(text).split(""); for (var i = 0; i < ch.length; i++){ var t = line + ch[i]; if (g.measureText(t).width > w && line){ var sp = line.lastIndexOf(" "); n++; if (sp > line.length * 0.45 && ch[i] !== " ") line = line.slice(sp + 1) + ch[i]; else line = ch[i] === " " ? "" : ch[i]; } else line = t; } if (line) n++; return Math.min(n, max || 3); }
  function liveWatch(W_){   // 이미 지난 오늘 일정(「09시 …」)은 빼기
    var hh = kst().getUTCHours();
    return (W_ || []).map(function(w){ if (w[0] !== "오늘") return w; var parts = String(w[1]).split(" · ").filter(function(x){ var m = /^(\d{1,2})시/.exec(x.trim()); return !m || +m[1] > hh; }); return parts.length ? [w[0], parts.join(" · ")] : null; }).filter(Boolean);
  }
  function bKpis(g, y, K){
    if (!K || !K.length) return 0;
    var n = Math.min(K.length, 4), gap = 16, w = (CW - gap * (n - 1)) / n, big = K.some(function(k){ return k.big; }), h = big ? 150 : 126;
    K.slice(0, n).forEach(function(k, i){
      var x = MX + i * (w + gap);
      rr(g, x, y, w, h, 20, TILE);
      g.fillStyle = SUB; font(g, 600, 23); wrap(g, k.l, x + 20, y + 40, w - 36, 26, 1);
      var vs = k.big ? 58 : 44, vy = y + (k.big ? 112 : 96);
      g.fillStyle = k.neutral ? INK : cls(k.v); font(g, 800, vs); var vw = g.measureText(k.v).width;
      if (vw > w - 40){ font(g, 800, Math.floor(vs * (w - 40) / vw)); vw = g.measureText(k.v).width; }
      g.fillText(k.v, x + 20, vy);
      if (k.s){ g.fillStyle = MUT; font(g, 500, 21); if (vw + 14 + g.measureText(k.s).width < w - 36) g.fillText(k.s, x + 20 + vw + 12, vy); else g.fillText(k.s, x + 20, vy + 26); }
    });
    return h + 24;
  }
  function bChips(g, y, C){
    if (!C || !C.length) return 0;
    var x = MX; font(g, 600, 24);
    C.forEach(function(c){ var w = g.measureText(c).width + 32; if (x + w > W - MX) return; rr(g, x, y, w, 44, 22, "#e9ecf3"); g.fillStyle = ACC; g.fillText(c, x + 16, y + 30); x += w + 10; });
    return 44 + 22;
  }
  function bBars(g, y, B){
    if (!B || !B.items || !B.items.length) return 0;
    var items = B.items, n = items.length, rowH = 44, lw = 230, bx = MX + lw + 16, bw = CW - lw - 16 - 120;
    var h = 36 + n * rowH + 14; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText(B.title, MX + 22, y + 32);
    var mx = Math.max.apply(null, items.map(function(i){ return Math.abs(i.v); }).concat([0.1])), zero = B.plain ? bx : bx + bw / 2;
    items.forEach(function(it, i){
      var yy = y + 36 + i * rowH + 10;
      g.fillStyle = INK; font(g, 600, 24); wrap(g, it.n, MX + 22, yy + 24, lw - 10, 26, 1);
      var len = Math.abs(it.v) / mx * (B.plain ? bw - 6 : bw / 2 - 6);
      g.fillStyle = "#eef0f4"; g.fillRect(bx, yy + 8, bw, 20);
      g.fillStyle = B.plain ? (i === 0 ? ACC : "#9aa0ab") : it.v >= 0 ? UP : DN; g.fillRect(it.v >= 0 ? zero : zero - len, yy + 8, Math.max(2, len), 20);
      g.fillStyle = B.plain ? INK : cls(it.v); font(g, 800, 26); g.textAlign = "right"; g.fillText(B.plain ? (+it.v).toFixed(2) + "%" : pct(it.v), W - MX - 22, yy + 26); g.textAlign = "left";
    });
    return h + 24;
  }
  var COLS = ["#1f2d4d", "#3b5bdb", "#d9a441", "#8a94a8"];
  function bAlloc(g, y, A, big){
    if (!A || !A.length) return 0;
    if (!big){
      var h = 36 + 56 + 6; rr(g, MX, y, CW, h, 20, TILE);
      g.fillStyle = SUB; font(g, 700, 24); g.fillText("오늘의 자산배분 제안", MX + 22, y + 32);
      var x = MX + 22, bw = CW - 44, yy = y + 46;
      A.forEach(function(a, i){ var w = bw * a.pct / 100; g.fillStyle = COLS[i % 4]; g.fillRect(x, yy, w, 22); x += w; });
      x = MX + 22; font(g, 600, 21);
      A.forEach(function(a, i){ g.fillStyle = COLS[i % 4]; g.fillRect(x, yy + 34, 14, 14); g.fillStyle = INK; var t = a.n + " " + a.pct + "%"; g.fillText(t, x + 20, yy + 47); x += g.measureText(t).width + 40; });
      return h + 24;
    }
    var h2 = 20 + A.length * 84 + 10; rr(g, MX, y, CW, h2, 20, TILE);
    A.forEach(function(a, i){
      var yy = y + 20 + i * 84;
      g.fillStyle = INK; font(g, 700, 30); g.fillText(a.n, MX + 22, yy + 30);
      g.fillStyle = COLS[i % 4]; font(g, 800, 36); g.textAlign = "right"; g.fillText(a.pct + "%", W - MX - 22, yy + 32); g.textAlign = "left";
      g.fillStyle = "#eef0f4"; g.fillRect(MX + 22, yy + 42, CW - 44, 14); g.fillStyle = COLS[i % 4]; g.fillRect(MX + 22, yy + 42, (CW - 44) * a.pct / 100, 14);
      if (a.s){ g.fillStyle = MUT; font(g, 500, 21); g.fillText(a.s, MX + 22, yy + 76); }
    });
    return h2 + 24;
  }
  function bLine(g, y, L){
    if (!L) return 0;
    var h = 250; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText((L.from ? L.from + "부터 " : "") + L.la + " vs " + L.lb, MX + 22, y + 32);
    var x0 = MX + 22, x1 = W - MX - 22, y0 = y + 56, y1 = y + h - 44, all = L.a.concat(L.b), mn = Math.min.apply(null, all), mx = Math.max.apply(null, all); if (mx === mn) mx = mn + 1;
    var X = function(i, n){ return x0 + (x1 - x0) * i / Math.max(1, n - 1); }, Y = function(v){ return y1 - (v - mn) / (mx - mn) * (y1 - y0); };
    g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke();
    [[L.b, "#9aa0ab", 4], [L.a, ACC, 6]].forEach(function(s){ var v = s[0]; g.strokeStyle = s[1]; g.lineWidth = s[2]; g.lineJoin = "round"; g.beginPath(); v.forEach(function(p, i){ i ? g.lineTo(X(i, v.length), Y(p)) : g.moveTo(X(i, v.length), Y(p)); }); g.stroke(); });
    font(g, 700, 22); g.fillStyle = ACC; g.fillText("— " + L.la + " " + pct(L.a[L.a.length - 1]), x0, y + h - 14); g.fillStyle = "#9aa0ab"; g.textAlign = "right"; g.fillText("— " + L.lb + " " + pct(L.b[L.b.length - 1]), x1, y + h - 14); g.textAlign = "left";
    return h + 24;
  }
  function bTiles(g, y, T){
    if (!T || !T.length) return 0;
    var n = T.length, gap = 16, w = (CW - gap * (n - 1)) / n, h = 150;
    T.forEach(function(t, i){ var x = MX + i * (w + gap); rr(g, x, y, w, h, 20, TILE);
      g.fillStyle = SUB; font(g, 600, 23); g.fillText(t.l, x + 22, y + 40);
      g.fillStyle = INK; font(g, 800, 36); wrap(g, t.v, x + 22, y + 90, w - 44, 40, 1);
      if (t.s){ g.fillStyle = MUT; font(g, 500, 21); wrap(g, t.s, x + 22, y + 126, w - 44, 24, 1); } });
    return h + 24;
  }
  function bTimeline(g, y, T){
    if (!T || !T.to) return 0;
    var h = 150; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("언제까지 · " + T.label, MX + 22, y + 32);
    var x0 = MX + 50, x1 = W - MX - 50, yy = y + 84, t0 = Date.parse(T.from + "T00:00:00Z"), t1 = Date.parse(T.to + "T00:00:00Z");
    g.strokeStyle = "#dfe3ea"; g.lineWidth = 10; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke();
    if (T.freq && t1 > t0 && (t1 - t0) / 2592e6 / T.freq <= 24){ var d = new Date(t1), k = 0; while (k < 400){ d.setUTCMonth(d.getUTCMonth() - T.freq); k++; if (d.getTime() <= t0) break; var x = x0 + (x1 - x0) * (d.getTime() - t0) / (t1 - t0); g.fillStyle = "#d9a441"; g.beginPath(); g.arc(x, yy, 8, 0, 7); g.fill(); } }
    g.fillStyle = ACC; g.beginPath(); g.arc(x0, yy, 13, 0, 7); g.fill(); g.beginPath(); g.arc(x1, yy, 13, 0, 7); g.fill();
    g.fillStyle = INK; font(g, 600, 22); g.fillText("오늘 " + md(T.from), x0 - 30, yy + 46); g.textAlign = "right"; g.fillText("만기 " + T.to, x1 + 30, yy + 46); g.textAlign = "left";
    if (T.freq){ g.fillStyle = MUT; font(g, 500, 20); g.textAlign = "center"; g.fillText((t1 - t0) / 2592e6 / T.freq <= 24 ? "● 이자 받는 날" : T.freq + "개월마다 이자", (x0 + x1) / 2, yy + 46); g.textAlign = "left"; }
    return h + 24;
  }
  function bSteps(g, y, S){
    if (!S || !S.bars || !S.bars.length) return 0;
    var h = 300; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("조기상환 조건 — 평가일에 기초자산이 이 선 위면 상환", MX + 22, y + 32);
    var n = S.bars.length, x0 = MX + 80, x1 = W - MX - 30, y0 = y + 66, y1 = y + h - 54, lo = Math.min(S.ki != null ? S.ki : 100, Math.min.apply(null, S.bars)) - 15, hi = 106;
    var Y = function(v){ return y1 - (v - lo) / (hi - lo) * (y1 - y0); }, cw = (x1 - x0) / n;
    g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, Y(100)); g.lineTo(x1, Y(100)); g.stroke(); g.fillStyle = MUT; font(g, 500, 20); g.fillText("기준 100", MX + 18, Y(100) + 7);
    S.bars.forEach(function(b, i){ var x = x0 + i * cw; g.fillStyle = "#dbe4ff"; g.fillRect(x + 6, Y(b), cw - 12, y1 - Y(b)); g.strokeStyle = "#3b5bdb"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 6, Y(b)); g.lineTo(x + cw - 6, Y(b)); g.stroke();
      g.fillStyle = "#3b5bdb"; font(g, 800, 24); g.textAlign = "center"; g.fillText(b + "%", x + cw / 2, Y(b) - 10); g.fillStyle = MUT; font(g, 500, 20); g.fillText(i + 1 === n ? "만기" : (i + 1) + "차", x + cw / 2, y1 + 30); g.textAlign = "left"; });
    if (S.ki != null){ g.strokeStyle = UP; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(x0, Y(S.ki)); g.lineTo(x1, Y(S.ki)); g.stroke(); g.setLineDash([]); g.fillStyle = UP; font(g, 700, 20); g.fillText("낙인 " + S.ki, MX + 18, Y(S.ki) + 7); }
    return h + 24;
  }
  function bProb(g, y, P){
    if (!P || !P.k) return 0;
    var h = 134; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("과거 재생 — 각 평가일까지 상환될 누적 확률 (" + P.n.toLocaleString() + "번)", MX + 22, y + 32);
    var n = P.k.length, x0 = MX + 22, bw = (CW - 44 - (n - 1) * 10) / n;
    P.k.forEach(function(v, i){ var x = x0 + i * (bw + 10); g.fillStyle = "#eef0f4"; g.fillRect(x, y + 50, bw, 22); g.fillStyle = "#3b5bdb"; g.fillRect(x, y + 50, bw * v / 100, 22);
      g.fillStyle = INK; font(g, 700, 21); g.textAlign = "center"; g.fillText(Math.round(v) + "%", x + bw / 2, y + 100); g.fillStyle = MUT; font(g, 500, 18); g.fillText(i + 1 === n ? "만기" : (i + 1) + "차", x + bw / 2, y + 124); g.textAlign = "left"; });
    return h + 24;
  }
  function bRows(g, y, R, mode){   // 이름 · 값(%) · 작은 설명  — 테마·거래대금·집중 ETF·국면 근거·일정
    if (!R || !R.items || !R.items.length) return 0;
    var items = R.items.slice(0, 5), rowH = mode === "text" ? 66 : 62, h = 40 + items.length * rowH + 6; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText(R.title, MX + 22, y + 32);
    items.forEach(function(it, i){
      var yy = y + 40 + i * rowH;
      g.fillStyle = INK; font(g, 700, 27); wrap(g, it.n, MX + 22, yy + 28, mode === "text" ? 200 : CW - 180, 30, 1);
      if (it.v != null && mode !== "text"){ g.fillStyle = cls(it.v); font(g, 800, 28); g.textAlign = "right"; g.fillText(typeof it.v === "number" ? pct(it.v) : it.v, W - MX - 22, yy + 29); g.textAlign = "left"; }
      if (mode === "text"){ g.fillStyle = INK; font(g, 600, 25); wrap(g, it.s + (it.v ? "  →  " + it.v : ""), MX + 232, yy + 28, CW - 260, 30, 2); }
      else if (it.s){ g.fillStyle = MUT; font(g, 500, 22); wrap(g, it.s, MX + 22, yy + 54, CW - 60, 24, 1); }
      if (i < items.length - 1){ g.fillStyle = LINE; g.fillRect(MX + 22, yy + rowH - 4, CW - 44, 1); }
    });
    return h + 24;
  }
  function bRisk(g, y, r, title){
    if (!r) return 0;
    var h = 96; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText(title || "위험 등급", MX + 22, y + 32);
    var x0 = MX + 160, bw = (CW - 200) / 6;
    for (var i = 1; i <= 6; i++){ var x = x0 + (i - 1) * bw; g.fillStyle = i === r ? (i <= 2 ? UP : i <= 4 ? "#d9a441" : "#3fb950") : "#eef0f4"; rr(g, x + 3, y + 48, bw - 6, 26, 8, g.fillStyle); g.fillStyle = i === r ? "#fff" : MUT; font(g, 700, 20); g.textAlign = "center"; g.fillText(i === 1 ? "1 높음" : i === 6 ? "6 낮음" : String(i), x + bw / 2, y + 67); g.textAlign = "left"; }
    return h + 24;
  }
  function bHero(g, y, Hh){
    if (!Hh) return 0;
    var h = 300; rr(g, MX, y, CW, h, 24, TILE);
    g.fillStyle = SUB; font(g, 600, 26); g.fillText(Hh.name + (Hh.t ? "  " + Hh.t : ""), MX + 28, y + 46);
    g.fillStyle = cls(Hh.chg); font(g, 800, 96); var v = pct(Hh.chg); g.fillText(v, MX + 28, y + 150);
    g.fillStyle = INK; font(g, 700, 34); g.fillText(Hh.last ? Math.round(Hh.last).toLocaleString() : "", MX + 28, y + 200);
    g.fillStyle = SUB; font(g, 500, 24); g.fillText(Hh.sub || "", MX + 28, y + 240);
    // 오른쪽: 오늘 흐름(10분마다) 또는 한 달 흐름
    var x0 = MX + 470, x1 = W - MX - 28, y0 = y + 60, y1 = y + 236;
    var ser = Hh.intra ? Hh.intra.map(function(p){ return p.k; }) : null, lab = "오늘 흐름 (전일 대비 %)";
    if (!ser && Hh.hist && Hh.hist.length > 5){ ser = Hh.hist; lab = "최근 한 달 흐름"; }
    if (ser){
      var mn = Math.min.apply(null, ser), mx = Math.max.apply(null, ser); if (Hh.intra){ mn = Math.min(mn, 0); mx = Math.max(mx, 0); } if (mx === mn) mx = mn + 1;
      var X = function(i){ return x0 + (x1 - x0) * i / Math.max(1, ser.length - 1); }, Y = function(v){ return y1 - (v - mn) / (mx - mn) * (y1 - y0); };
      g.fillStyle = SUB; font(g, 600, 22); g.fillText(lab, x0, y + 44);
      if (Hh.intra){ g.strokeStyle = LINE; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke(); g.setLineDash([]); }
      var col = ser[ser.length - 1] >= (Hh.intra ? 0 : ser[0]) ? UP : DN;
      g.beginPath(); ser.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.lineTo(X(ser.length - 1), y1); g.lineTo(x0, y1); g.closePath(); g.fillStyle = col === UP ? "rgba(214,69,61,.12)" : "rgba(47,111,221,.12)"; g.fill();
      g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); ser.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(X(ser.length - 1), Y(ser[ser.length - 1]), 8, 0, 7); g.fill();
      g.fillStyle = MUT; font(g, 500, 20); g.fillText(Hh.intra ? Hh.intra[0].t : "한 달 전", x0, y1 + 28); g.textAlign = "right"; g.fillText(Hh.intra ? Hh.intra[Hh.intra.length - 1].t : "오늘", x1, y1 + 28); g.textAlign = "left";
      if (!Hh.intra){ var r1 = (ser[ser.length - 1] / ser[0] - 1) * 100; g.fillStyle = cls(r1); font(g, 700, 22); g.textAlign = "right"; g.fillText("한 달 " + pct(r1), x1, y + 44); g.textAlign = "left"; }
    }
    if (Hh.intra && Hh.hist && Hh.hist.length > 5){ var r2 = (Hh.hist[Hh.hist.length - 1] / Hh.hist[0] - 1) * 100; g.fillStyle = SUB; font(g, 600, 22); g.fillText("최근 한 달 " , MX + 28, y + 276); g.fillStyle = cls(r2); font(g, 800, 22); g.fillText(pct(r2), MX + 28 + 112, y + 276); }
    return h + 24;
  }
  function bWorld(g, y, Wd){
    if (!Wd || !Wd.length) return 0;
    var n = Math.min(6, Wd.length), gap = 12, w = (CW - gap * (n - 1)) / n, h = 138;
    Wd.slice(0, n).forEach(function(x, i){ var xx = MX + i * (w + gap), bg = x.v == null || x.v === 0 ? "#eef0f4" : x.v > 0 ? "rgba(214,69,61,.10)" : "rgba(47,111,221,.10)";
      rr(g, xx, y, w, h, 18, bg);
      font(g, 600, 28); g.fillStyle = INK; g.fillText(x.f, xx + 14, y + 38);
      g.fillStyle = SUB; font(g, 600, 20); wrap(g, x.n, xx + 14, y + 68, w - 22, 22, 1);
      g.fillStyle = cls(x.v); font(g, 800, 34); g.fillText(pct(x.v), xx + 14, y + 110);
      if (x.s){ g.fillStyle = MUT; font(g, 500, 18); wrap(g, x.s, xx + 14, y + 130, w - 22, 20, 1); } });
    return h + 24;
  }
  function bHeat(g, y, Hm){
    if (!Hm || Hm.length < 8) return 0;
    var srt = Hm.slice().sort(function(a, b){ return b.v - a.v; }), items = srt.length > 18 ? srt.slice(0, 12).concat(srt.slice(-6)) : srt, cols = 6, rows = Math.ceil(items.length / cols), gap = 8, w = (CW - gap * (cols - 1)) / cols, th = 76, h = 40 + rows * (th + gap) + 8;
    rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("업종 열지도 — 강한 12 · 약한 6 (빨강 오름 · 파랑 내림)", MX + 22, y + 32);
    var mx = Math.max.apply(null, items.map(function(i){ return Math.abs(i.v); }).concat([1]));
    items.forEach(function(it, i){ var c = i % cols, r = Math.floor(i / cols), x = MX + 22 + c * (w + gap) - 22 + 22, yy = y + 44 + r * (th + gap);
      x = MX + 12 + c * (w - 4 + gap) ; var ww = w - 4;
      var a = Math.min(1, 0.18 + Math.abs(it.v) / mx * 0.82), bg = it.v > 0 ? "rgba(214,69,61," + a.toFixed(2) + ")" : it.v < 0 ? "rgba(47,111,221," + a.toFixed(2) + ")" : "#e6e8ec";
      rr(g, x, yy, ww, th, 12, bg);
      var dark = a > 0.5; g.fillStyle = dark ? "#fff" : INK; font(g, 700, 20); wrap(g, it.n, x + 10, yy + 30, ww - 16, 22, 1);
      font(g, 800, 24); g.fillText(pct(it.v), x + 10, yy + 62); });
    return h + 24;
  }
  function bGauge(g, y, G, T){
    if (!G) return 0;
    var h = 150; rr(g, MX, y, CW, h, 20, TILE);
    var upr = Math.round(G.up / G.total * 100), dnr = Math.round(G.down / G.total * 100);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("시장 온도 — 오늘 오른 종목 " + upr + "% (" + G.total.toLocaleString() + "개 중)", MX + 22, y + 32);
    var x0 = MX + 22, bw = CW - 44, yy = y + 52;
    g.fillStyle = DN; rr(g, x0, yy, bw, 30, 15, DN); g.fillStyle = "#c9ced8"; g.fillRect(x0 + bw * upr / 100, yy, bw * (100 - upr - dnr) / 100, 30); g.fillStyle = UP; rr(g, x0, yy, bw * upr / 100, 30, 15, UP); g.fillRect(x0 + 15, yy, Math.max(0, bw * upr / 100 - 15), 30);
    g.fillStyle = "#fff"; font(g, 800, 22); g.fillText("오름 " + upr + "%", x0 + 14, yy + 22); g.textAlign = "right"; g.fillText("내림 " + dnr + "%", x0 + bw - 14, yy + 22); g.textAlign = "left";
    var mood = upr >= 70 ? "🔥 거의 다 오르는 날" : upr >= 55 ? "🙂 오르는 종목이 더 많아요" : upr >= 45 ? "😐 반반이에요" : upr >= 30 ? "😟 내리는 종목이 더 많아요" : "🥶 거의 다 내리는 날";
    g.fillStyle = INK; font(g, 700, 26); g.fillText(mood, x0, y + 122);
    g.fillStyle = MUT; font(g, 500, 22); g.textAlign = "right"; g.fillText("상한가 " + G.lu + " · 하한가 " + G.ld, x0 + bw, y + 122); g.textAlign = "left";
    return h + 24;
  }
  function bAdvice(g, y, A, name){   // 📌 PB 코멘트 — 지금 해석 · 앞으로 볼 것 · 이렇게 대응
    if (!A || !A.read) return 0;
    var pad = 28, tw = CW - pad * 2 - 8, yy, h;
    var measure = function(t, sz, mx){ font(g, 600, sz); return nLines(g, t, tw, mx); };
    var RL = A.maxRead || 3, nRead = measure(A.read, 30, RL), nPlan = 0; (A.plan || []).forEach(function(p){ nPlan += measure("✓ " + p, 26, 2); });
    h = 70 + nRead * 42 + 22 + (A.watch && A.watch.length ? 44 + A.watch.length * 40 + 16 : 0) + (nPlan ? 44 + nPlan * 36 + (A.plan.length * 8) : 0) + 20;
    rr(g, MX, y, CW, h, 24, "#1f2d4d");
    g.fillStyle = "#d9a441"; g.fillRect(MX, y + 24, 8, 44);
    var aT = cliLab() ? "📌 " + cliLab() + "께 드리는 말씀" + (A.title ? " — " + A.title : "") : "📌 " + (name ? name + "의 " : "PB ") + "코멘트" + (A.title ? " — " + A.title : " — 그래서 앞으로"), aF = 30;
    font(g, 800, aF); while (g.measureText(aT).width > CW - pad * 2 && aF > 22){ aF -= 2; font(g, 800, aF); }
    g.fillStyle = "#fff"; g.fillText(aT, MX + pad, y + 56);
    yy = y + 70;
    g.fillStyle = "#f3f5fa"; font(g, 600, 30); yy += wrap(g, A.read, MX + pad, yy + 34, tw, 42, RL) + 22;
    if (A.watch && A.watch.length){
      g.fillStyle = "#d9a441"; font(g, 800, 24); g.fillText("앞으로 볼 일정", MX + pad, yy + 26); yy += 44;
      A.watch.forEach(function(w){ rr(g, MX + pad, yy + 4, 150, 32, 16, "rgba(255,255,255,.12)"); g.fillStyle = "#fff"; font(g, 700, 21); g.textAlign = "center"; g.fillText(w[0], MX + pad + 75, yy + 27); g.textAlign = "left";
        g.fillStyle = "#e6e9f2"; font(g, 600, 24); wrap(g, w[1], MX + pad + 166, yy + 28, tw - 166, 28, 1); yy += 40; });
      yy += 16;
    }
    if (A.plan && A.plan.length){
      g.fillStyle = "#d9a441"; font(g, 800, 24); g.fillText("이렇게 대응해요", MX + pad, yy + 26); yy += 44;
      A.plan.forEach(function(p){ g.fillStyle = "#fff"; font(g, 600, 26); yy += wrap(g, "✓ " + p, MX + pad, yy + 26, tw, 36, 2) + 8; });
    }
    return h + 24;
  }
  function bBullets(g, y, B, title){
    if (!B || !B.length) return 0;
    var lines = B.slice(0, 4), lh = 40, est = 0; font(g, 600, 29);
    lines.forEach(function(t){ est += Math.min(3, Math.ceil(g.measureText("·  " + t).width / (CW - 60))) * lh + 12; });
    var h = (title ? 44 : 18) + est + 4; rr(g, MX, y, CW, h, 20, TILE);
    var yy = y + (title ? 44 : 18);
    if (title){ g.fillStyle = SUB; font(g, 700, 24); g.fillText(title, MX + 22, y + 32); }
    lines.forEach(function(t){ g.fillStyle = INK; font(g, 600, 29); yy += wrap(g, "·  " + t, MX + 22, yy + 30, CW - 60, lh, 3) + 12; });
    return h + 24;
  }
  function bEvents(g, y, E){
    if (!E || !E.length) return 0;
    var t = "📅 오늘  " + E.join("  ·  "); font(g, 600, 25);
    var n = Math.min(2, Math.ceil(g.measureText(t).width / (CW - 44))), h = 20 + n * 34; rr(g, MX, y, CW, h, 16, "#eef1f7");
    g.fillStyle = ACC; wrap(g, t, MX + 22, y + 36, CW - 44, 34, 2);
    return h + 24;
  }
  /* ───────────── 🎨 그림 머리 (10/28 13:35 「시황·종목 디자인·내용 업그레이드」 · Canva 크레딧 소진 → 코드로 그림, 하루 제한 없음) ───────────── */
  var TINT = {city_up: ["#121c45", "#7a2a3c"], city_dn: ["#0c1730", "#1f4f8f"], city_flat: ["#111a35", "#39476a"],
    chip: ["#0a1430", "#2446a8"], battery: ["#0b2118", "#2a7a45"], dna: ["#0a2626", "#1f7a6c"], bank: ["#17132e", "#4b3d86"], ship: ["#08203a", "#1d6f9c"],
    rocket: ["#0b0b24", "#3b2a7a"], net: ["#0b1a2e", "#1f6a8a"], energy: ["#24170a", "#8a5a14"], car: ["#14161c", "#4a5568"], build: ["#1f1a14", "#7a5a32"], shop: ["#2a0f22", "#8a2d5c"], chart: ["#101a33", "#33507a"]};
  function rnd(seed){ var s = seed || 7; return function(){ s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function scene(g, kind, bw, bh, mood){
    var t = TINT[kind] || TINT.chart, bg = g.createLinearGradient(0, 0, bw, bh); bg.addColorStop(0, t[0]); bg.addColorStop(1, t[1]); g.fillStyle = bg; g.fillRect(0, 0, bw, bh);
    var R = rnd(kind.length * 31 + 5), cx = bw * 0.78, cy = bh * 0.42;
    g.save(); g.strokeStyle = "rgba(255,255,255,.22)"; g.fillStyle = "rgba(255,255,255,.10)"; g.lineWidth = 3;
    var glow = function(x, y, r, col){ var gg = g.createRadialGradient(x, y, 0, x, y, r); gg.addColorStop(0, col); gg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    if (kind.indexOf("city") === 0){
      if (mood !== "dn"){ glow(bw * 0.8, bh * 0.36, 230, mood === "up" ? "rgba(255,170,90,.55)" : "rgba(255,220,150,.30)"); g.fillStyle = mood === "up" ? "rgba(255,196,120,.9)" : "rgba(255,230,180,.55)"; g.beginPath(); g.arc(bw * 0.8, bh * 0.36, 58, 0, 7); g.fill(); }
      if (mood !== "up"){ g.fillStyle = "rgba(255,255,255,.16)"; [[0.62, 0.22, 1], [0.86, 0.3, 1.3], [0.72, 0.42, .8]].forEach(function(c){ var x = bw * c[0], y = bh * c[1], s = c[2]; g.beginPath(); g.arc(x, y, 34 * s, 0, 7); g.arc(x + 40 * s, y - 16 * s, 44 * s, 0, 7); g.arc(x + 86 * s, y, 32 * s, 0, 7); g.rect(x, y, 86 * s, 30 * s); g.fill(); }); }
      var x = bw * 0.38; while (x < bw){ var w = 40 + R() * 70, h = 70 + R() * (bh * 0.55); g.fillStyle = "rgba(6,10,24,.55)"; g.fillRect(x, bh - h, w, h);
        g.fillStyle = "rgba(255,214,140,.55)"; for (var yy = bh - h + 14; yy < bh - 10; yy += 20) for (var xx = x + 8; xx < x + w - 8; xx += 16) if (R() < 0.35) g.fillRect(xx, yy, 6, 9); x += w + 6; }
      g.strokeStyle = mood === "dn" ? "rgba(140,190,255,.8)" : "rgba(255,150,130,.85)"; g.lineWidth = 5; g.beginPath(); var px = bw * 0.36, py = bh * (mood === "dn" ? 0.3 : 0.8);
      for (var i = 0; i <= 12; i++){ var X = px + (bw - px) * i / 12, Y = py + (mood === "dn" ? 1 : -1) * (bh * 0.45) * i / 12 + (R() - 0.5) * 40; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    } else if (kind === "chip"){
      glow(cx, cy, 260, "rgba(90,200,255,.35)");
      for (var k = 0; k < 18; k++){ var a = R() * 6.28, r0 = 110, r1 = 160 + R() * 260, x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0, xm = cx + Math.cos(a) * r1;
        g.strokeStyle = "rgba(120,210,255,.35)"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(xm, y0); g.lineTo(xm, y0 + (R() - 0.5) * 120); g.stroke(); g.fillStyle = "rgba(160,230,255,.8)"; g.beginPath(); g.arc(xm, y0, 5, 0, 7); g.fill(); }
      rr(g, cx - 110, cy - 110, 220, 220, 22, "rgba(15,30,70,.9)"); g.strokeStyle = "rgba(140,220,255,.8)"; g.lineWidth = 4; g.strokeRect(cx - 80, cy - 80, 160, 160);
      for (var p = 0; p < 7; p++){ var o = -90 + p * 30; g.fillStyle = "rgba(170,225,255,.7)"; g.fillRect(cx + o, cy - 132, 8, 22); g.fillRect(cx + o, cy + 110, 8, 22); g.fillRect(cx - 132, cy + o, 22, 8); g.fillRect(cx + 110, cy + o, 22, 8); }
      g.fillStyle = "rgba(140,220,255,.25)"; for (var m = 0; m < 4; m++) for (var n = 0; n < 4; n++) g.fillRect(cx - 70 + m * 36, cy - 70 + n * 36, 28, 28);
    } else if (kind === "battery"){
      glow(cx, cy, 240, "rgba(120,255,160,.30)");
      for (var b = 0; b < 3; b++){ var bx = cx - 190 + b * 130, by = cy - 90; rr(g, bx + 30, by - 16, 40, 18, 6, "rgba(220,255,230,.6)"); rr(g, bx, by, 100, 210, 18, "rgba(255,255,255,.14)"); g.strokeStyle = "rgba(200,255,215,.7)"; g.strokeRect(bx, by, 100, 210);
        var lv = 0.45 + b * 0.22; rr(g, bx + 10, by + 200 - 190 * lv, 80, 190 * lv - 10, 10, "rgba(120,240,150,.75)"); }
    } else if (kind === "dna"){
      glow(cx, cy, 240, "rgba(120,255,230,.28)");
      for (var s = 0; s <= 40; s++){ var yy2 = 20 + s * (bh - 40) / 40, ph = s * 0.42, xa = cx + Math.sin(ph) * 120, xb = cx - Math.sin(ph) * 120;
        g.strokeStyle = "rgba(200,255,245,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(xa, yy2); g.lineTo(xb, yy2); g.stroke();
        g.fillStyle = "rgba(140,255,230,.85)"; g.beginPath(); g.arc(xa, yy2, 7, 0, 7); g.fill(); g.fillStyle = "rgba(255,180,220,.85)"; g.beginPath(); g.arc(xb, yy2, 7, 0, 7); g.fill(); }
    } else if (kind === "bank"){
      glow(cx, cy, 240, "rgba(200,180,255,.28)"); g.fillStyle = "rgba(255,255,255,.22)";
      g.beginPath(); g.moveTo(cx - 220, cy - 40); g.lineTo(cx, cy - 150); g.lineTo(cx + 220, cy - 40); g.closePath(); g.fill();
      for (var c2 = 0; c2 < 5; c2++) g.fillRect(cx - 190 + c2 * 90, cy - 20, 34, 190); g.fillRect(cx - 230, cy + 175, 460, 22);
    } else if (kind === "ship"){
      glow(cx, cy - 40, 220, "rgba(150,220,255,.3)");
      g.fillStyle = "rgba(10,20,40,.75)"; g.beginPath(); g.moveTo(cx - 240, cy + 40); g.lineTo(cx + 240, cy + 40); g.lineTo(cx + 190, cy + 110); g.lineTo(cx - 210, cy + 110); g.closePath(); g.fill();
      ["#e8594f", "#f2b33d", "#3fa7e0", "#5cc46b"].forEach(function(col, i){ for (var j = 0; j < 3; j++){ g.fillStyle = col; g.globalAlpha = .8; g.fillRect(cx - 200 + i * 90 + j * 28, cy - 10 - (i % 2) * 26, 26, 48); } }); g.globalAlpha = 1;
      g.strokeStyle = "rgba(200,235,255,.4)"; for (var wv2 = 0; wv2 < 4; wv2++){ g.beginPath(); for (var xx2 = bw * 0.35; xx2 <= bw; xx2 += 20){ var Y2 = cy + 140 + wv2 * 26 + Math.sin(xx2 / 40 + wv2) * 8; xx2 === bw * 0.35 ? g.moveTo(xx2, Y2) : g.lineTo(xx2, Y2); } g.stroke(); }
    } else if (kind === "rocket"){
      for (var st = 0; st < 70; st++){ g.fillStyle = "rgba(255,255,255," + (0.3 + R() * 0.6).toFixed(2) + ")"; g.fillRect(bw * 0.3 + R() * bw * 0.7, R() * bh, 2 + R() * 2, 2 + R() * 2); }
      glow(cx + 60, cy + 120, 200, "rgba(150,120,255,.45)"); g.fillStyle = "rgba(120,100,230,.8)"; g.beginPath(); g.arc(cx + 60, cy + 150, 110, 0, 7); g.fill();
      g.strokeStyle = "rgba(220,210,255,.6)"; g.beginPath(); g.ellipse(cx + 60, cy + 150, 200, 46, -0.3, 0, 7); g.stroke();
      g.save(); g.translate(cx - 120, cy - 40); g.rotate(0.6); g.fillStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.moveTo(0, -70); g.quadraticCurveTo(28, -30, 22, 40); g.lineTo(-22, 40); g.quadraticCurveTo(-28, -30, 0, -70); g.fill();
      g.fillStyle = "rgba(255,170,80,.9)"; g.beginPath(); g.moveTo(-16, 42); g.lineTo(0, 100); g.lineTo(16, 42); g.fill(); g.restore();
    } else if (kind === "net"){
      var P = []; for (var nd = 0; nd < 22; nd++) P.push([bw * 0.4 + R() * bw * 0.58, 20 + R() * (bh - 40)]);
      g.strokeStyle = "rgba(140,220,255,.28)"; g.lineWidth = 2; P.forEach(function(a, i){ P.forEach(function(b2, j){ if (j > i && Math.hypot(a[0] - b2[0], a[1] - b2[1]) < 190){ g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); g.stroke(); } }); });
      P.forEach(function(a){ glow(a[0], a[1], 22, "rgba(140,230,255,.55)"); g.fillStyle = "rgba(200,245,255,.95)"; g.beginPath(); g.arc(a[0], a[1], 5, 0, 7); g.fill(); });
    } else if (kind === "energy"){
      glow(cx, cy, 250, "rgba(255,200,90,.38)"); g.fillStyle = "rgba(255,214,110,.9)";
      g.beginPath(); g.moveTo(cx + 20, cy - 150); g.lineTo(cx - 80, cy + 20); g.lineTo(cx - 5, cy + 20); g.lineTo(cx - 40, cy + 160); g.lineTo(cx + 90, cy - 30); g.lineTo(cx + 15, cy - 30); g.closePath(); g.fill();
    } else if (kind === "car"){
      g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(bw * 0.55, bh); g.lineTo(bw * 0.76, bh * 0.35); g.lineTo(bw * 0.8, bh * 0.35); g.lineTo(bw, bh); g.fill();
      g.strokeStyle = "rgba(255,230,140,.7)"; g.setLineDash([26, 22]); g.lineWidth = 6; g.beginPath(); g.moveTo(bw * 0.78, bh * 0.36); g.lineTo(bw * 0.88, bh); g.stroke(); g.setLineDash([]);
      glow(bw * 0.78, bh * 0.33, 160, "rgba(255,230,160,.4)");
    } else {
      for (var bb = 0; bb < 9; bb++){ var hh2 = 40 + bb * 22 + R() * 30; rr(g, bw * 0.45 + bb * 58, bh - 30 - hh2, 40, hh2, 8, "rgba(255,255,255," + (0.08 + bb * 0.025).toFixed(2) + ")"); }
      glow(bw * 0.92, bh * 0.25, 160, "rgba(160,200,255,.35)");
    }
    g.restore();
    var sh = g.createLinearGradient(0, 0, bw * 0.75, 0); sh.addColorStop(0, "rgba(6,10,24,.82)"); sh.addColorStop(0.55, "rgba(6,10,24,.45)"); sh.addColorStop(1, "rgba(6,10,24,0)"); g.fillStyle = sh; g.fillRect(0, 0, bw, bh);
  }
  var LUP = "#ff8f80", LDN = "#8fb8ff";
  function lcls(v){ return v == null || v === 0 ? "#fff" : v > 0 ? LUP : LDN; }
  function topLine(g, name){ headLine(g, name, 58, "rgba(255,255,255,.8)", "#fff"); }
  function spark(g, ser, x0, y0, x1, y1, zero, labs){
    if (!ser || ser.length < 3) return;
    var mn = Math.min.apply(null, ser), mx = Math.max.apply(null, ser); if (zero){ mn = Math.min(mn, 0); mx = Math.max(mx, 0); } if (mx === mn) mx = mn + 1;
    var X = function(i){ return x0 + (x1 - x0) * i / (ser.length - 1); }, Y = function(v){ return y1 - (v - mn) / (mx - mn) * (y1 - y0); };
    var upc = ser[ser.length - 1] >= (zero ? 0 : ser[0]), col = upc ? LUP : LDN;
    if (zero){ g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke(); g.setLineDash([]); }
    var fg = g.createLinearGradient(0, y0, 0, y1); fg.addColorStop(0, upc ? "rgba(255,143,128,.45)" : "rgba(143,184,255,.45)"); fg.addColorStop(1, "rgba(255,255,255,0)");
    g.beginPath(); ser.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath(); g.fillStyle = fg; g.fill();
    g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); ser.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x1, Y(ser[ser.length - 1]), 9, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x1, Y(ser[ser.length - 1]), 6, 0, 7); g.fill();
    if (labs){ g.fillStyle = "rgba(255,255,255,.65)"; font(g, 500, 20); g.fillText(labs[0], x0, y1 + 28); g.textAlign = "right"; g.fillText(labs[1], x1, y1 + 28); g.textAlign = "left"; }
  }
  function bannerMarket(g, C, name){
    var B = C.hero || {}, chg = B.chg, mood = chg == null ? "flat" : chg >= 0.5 ? "up" : chg <= -0.5 ? "dn" : "flat", bh = 520;
    scene(g, "city_" + mood, W, bh, mood); topLine(g, name);
    var wx = chg == null ? "🌤️" : chg >= 2 ? "☀️" : chg >= 0.5 ? "🌤️" : chg > -0.5 ? "⛅" : chg > -2 ? "🌧️" : "⛈️";
    var wd = chg == null ? "" : chg >= 2 ? "맑음 · 크게 오름" : chg >= 0.5 ? "대체로 맑음" : chg > -0.5 ? "흐림 · 제자리" : chg > -2 ? "비 · 내림" : "폭풍 · 크게 내림";
    g.fillStyle = "#fff"; font(g, 800, 54); g.fillText("오늘의 시장 날씨 " + wx, MX, 134);
    g.fillStyle = "rgba(255,255,255,.82)"; font(g, 600, 26); wrap(g, (C.label || "") + (wd ? " · " + wd : ""), MX, 178, CW, 30, 1);
    if (chg != null){
      g.fillStyle = "rgba(255,255,255,.75)"; font(g, 700, 26); g.fillText("코스피" + (B.t ? "  " + B.t : ""), MX, 248);
      g.fillStyle = lcls(chg); font(g, 800, 108); g.fillText(pct(chg), MX - 4, 350);
      g.fillStyle = "#fff"; font(g, 800, 40); g.fillText(B.last ? Math.round(B.last).toLocaleString() : "", MX, 404);
      g.fillStyle = "rgba(255,255,255,.8)"; font(g, 600, 24); g.fillText(B.sub || "", MX, 446);
      if (B.hist && B.hist.length > 5){ var r2 = (B.hist[B.hist.length - 1] / B.hist[0] - 1) * 100; g.fillText("최근 한 달 ", MX, 484); g.fillStyle = lcls(r2); font(g, 800, 24); g.fillText(pct(r2), MX + 118, 484); }
      var ser = B.intra ? B.intra.map(function(p){ return p.k; }) : B.hist;
      if (ser){ rr(g, 540, 222, W - MX - 540, 256, 22, "rgba(255,255,255,.08)"); g.fillStyle = "rgba(255,255,255,.75)"; font(g, 600, 21); g.fillText(B.intra ? "오늘 흐름 (전일 대비 %)" : "최근 한 달", 566, 256);
        spark(g, ser, 566, 276, W - MX - 30, 430, !!B.intra, B.intra ? [B.intra[0].t, B.intra[B.intra.length - 1].t] : ["한 달 전", "오늘"]); }
    }
    return bh + 30;
  }
  function bannerStock(g, C, name){
    var bh = 470, im = C.img, S = C.top || {};
    g.save(); g.beginPath(); g.rect(0, 0, W, bh); g.clip();
    if (im){ var sc = Math.max(W / im.width, bh / im.height), iw = im.width * sc, ih = im.height * sc; g.drawImage(im, (W - iw) / 2, (bh - ih) / 2, iw, ih); var gr = g.createLinearGradient(0, 0, 0, bh); gr.addColorStop(0, "rgba(6,10,24,.35)"); gr.addColorStop(1, "rgba(6,10,24,.9)"); g.fillStyle = gr; g.fillRect(0, 0, W, bh); }
    else scene(g, C.scene || "chart", W, bh);
    g.restore(); topLine(g, name);
    g.fillStyle = "#fff"; font(g, 800, 58); wrap(g, C.title, MX, 138, CW, 62, 1);
    g.fillStyle = "rgba(255,255,255,.8)"; font(g, 600, 25); wrap(g, C.sub || "", MX, 180, CW, 30, 1);
    if (S.price){
      g.fillStyle = "rgba(255,255,255,.72)"; font(g, 700, 24); g.fillText(S.lab || "", MX, 252);
      g.fillStyle = "#fff"; font(g, 800, 76); g.fillText(S.price, MX - 2, 336); var pw = g.measureText(S.price).width;
      if (S.chg != null){ font(g, 800, 36); var tx = pct(S.chg), tw2 = g.measureText(tx).width + 36; rr(g, MX + pw + 22, 290, tw2, 54, 27, S.chg > 0 ? "rgba(255,110,95,.92)" : S.chg < 0 ? "rgba(90,140,255,.92)" : "rgba(255,255,255,.25)"); g.fillStyle = "#fff"; g.fillText(tx, MX + pw + 40, 330); }
      if (S.twin){ g.fillStyle = "rgba(255,255,255,.9)"; font(g, 700, 24); wrap(g, S.twin, MX, 382, CW, 28, 1); }
    }
    if (C.about){ rr(g, MX, bh - 72, CW, 50, 14, "rgba(255,255,255,.12)"); g.fillStyle = "rgba(255,255,255,.92)"; font(g, 600, 23); wrap(g, "🏢 " + C.about, MX + 18, bh - 38, CW - 36, 26, 1); }
    return bh + 30;
  }
  function bKey(g, y, K){   // 오늘 핵심 3줄
    if (!K || !K.length) return 0;
    var h = 58 + K.length * 62; rr(g, MX, y, CW, h, 22, TILE);
    g.fillStyle = SUB; font(g, 800, 24); g.fillText("오늘 핵심 3줄", MX + 24, y + 38);
    K.forEach(function(k, i){ var yy = y + 58 + i * 62; rr(g, MX + 22, yy + 4, 48, 48, 24, "#f1f3f8"); font(g, 600, 26); g.fillStyle = INK; g.textAlign = "center"; g.fillText(k[0], MX + 46, yy + 38); g.textAlign = "left";
      g.fillStyle = INK; font(g, 700, 28); wrap(g, k[1], MX + 86, yy + 38, CW - 110, 32, 1); });
    return h + 24;
  }
  function bStars(g, y, S){   // 오늘 돈이 몰린 종목 (거래대금 상위)
    if (!S || S.length < 3) return 0;
    var n = Math.min(5, S.length), h = 60 + n * 64; rr(g, MX, y, CW, h, 22, TILE);
    g.fillStyle = SUB; font(g, 800, 24); g.fillText("💰 오늘 돈이 가장 많이 몰린 종목 (거래대금 순)", MX + 24, y + 38);
    var mxv = Math.max.apply(null, S.slice(0, n).map(function(s){ return s.v || 0; }).concat([1]));
    S.slice(0, n).forEach(function(s, i){ var yy = y + 56 + i * 64;
      rr(g, MX + 22, yy + 50, (CW - 44) * (s.v || 0) / mxv, 6, 3, s.r >= 0 ? "rgba(214,69,61,.25)" : "rgba(47,111,221,.25)");
      g.fillStyle = MUT; font(g, 800, 26); g.fillText(String(i + 1), MX + 24, yy + 38);
      g.fillStyle = INK; font(g, 800, 28); wrap(g, s.n, MX + 60, yy + 38, 300, 30, 1);
      g.textAlign = "right"; g.fillStyle = MUT; font(g, 500, 21); g.fillText(s.v ? "거래 " + (s.v >= 10000 ? (s.v / 10000).toFixed(1) + "조" : Math.round(s.v).toLocaleString() + "억") : "", MX + 520, yy + 38);
      g.fillStyle = SUB; font(g, 700, 25); g.fillText(Math.round(s.p).toLocaleString() + "원", MX + 770, yy + 38);
      font(g, 800, 30); g.fillStyle = cls(s.r); g.fillText(pct(s.r), W - MX - 24, yy + 38); g.textAlign = "left"; });
    return h + 24;
  }
  function bFin(g, y, F_){   // 실적 흐름 — 매출 막대 + 영업이익
    if (!F_ || F_.rows.length < 3) return 0;
    var h = 330; rr(g, MX, y, CW, h, 22, TILE);
    g.fillStyle = SUB; font(g, 800, 24); g.fillText("📊 실적 흐름 — 매출(막대) · 영업이익(아래)", MX + 24, y + 38);
    if (F_.head){ g.fillStyle = INK; font(g, 700, 24); g.textAlign = "right"; g.fillText(F_.head, W - MX - 24, y + 38); g.textAlign = "left"; }
    var R_ = F_.rows, n = R_.length, mx = Math.max.apply(null, R_.map(function(r){ return r.rev; })), bw = (CW - 48) / n, base = y + 236;
    R_.forEach(function(r, i){ var x = MX + 24 + i * bw, hh = Math.max(6, r.rev / mx * 150), last = i === n - 1;
      rr(g, x + bw * 0.2, base - hh, bw * 0.6, hh, 10, last ? "#3b5bdb" : "#c9d3f0");
      g.fillStyle = last ? INK : SUB; font(g, 800, 24); g.textAlign = "center"; g.fillText(F_.fmt(r.rev), x + bw / 2, base - hh - 12);
      g.fillStyle = MUT; font(g, 600, 20); g.fillText(r.y, x + bw / 2, base + 28);
      g.fillStyle = r.op == null ? MUT : r.op >= 0 ? "#2f9e44" : DN; font(g, 700, 21); g.fillText(r.op == null ? "–" : "이익 " + F_.fmt(r.op), x + bw / 2, base + 58); g.textAlign = "left"; });
    return h + 24;
  }
  /* ───────────── 🖼 화면 한 장 (10/28 15:39 「어디에 있던 그 화면의 대부분을 차지하는 내용을 원페이지로 — 시황 보내듯 깔끔하게」) ───────────── */
  function bannerScreen(g, C, name){
    var bh = C.hero || (C.stats && C.stats.length) ? 470 : 300, mood = C.mood || "flat";
    scene(g, C.scene || "chart", W, bh, mood); topLine(g, name);
    g.fillStyle = "#fff"; font(g, 800, 54); wrap(g, C.title, MX, 134, CW, 60, 1);
    if (C.sub){ g.fillStyle = "rgba(255,255,255,.82)"; font(g, 600, 25); wrap(g, C.sub, MX, 178, CW, 30, 1); }
    if (C.hero){
      var Hh = C.hero; g.fillStyle = "rgba(255,255,255,.75)"; font(g, 700, 25); wrap(g, Hh.l || "", MX, 250, 470, 28, 1);
      g.fillStyle = Hh.c === "up" ? LUP : Hh.c === "dn" ? LDN : "#fff"; var hs = 96; font(g, 800, hs); while (g.measureText(String(Hh.v)).width > 470 && hs > 50){ hs -= 6; font(g, 800, hs); } g.fillText(String(Hh.v), MX - 2, 348);
      if (Hh.s){ g.fillStyle = "rgba(255,255,255,.85)"; font(g, 600, 24); wrap(g, Hh.s, MX, 398, 470, 28, 2); }
    }
    if (C.stats && C.stats.length){
      var S_ = C.stats.slice(0, 4), x0 = C.hero ? 560 : MX, bw = W - MX - x0, rh = Math.min(62, 230 / S_.length);
      rr(g, x0, 222, bw, rh * S_.length + 26, 22, C.hero ? "rgba(255,255,255,.10)" : "rgba(6,10,24,.62)");
      S_.forEach(function(s, i){ var yy = 222 + 13 + i * rh + rh / 2 + 9;
        g.fillStyle = "rgba(255,255,255,.78)"; font(g, 600, 22); wrap(g, s.l, x0 + 22, yy, bw * 0.55, 26, 1);
        g.fillStyle = s.c === "up" ? LUP : s.c === "dn" ? LDN : "#fff"; font(g, 800, 30); g.textAlign = "right"; g.fillText(String(s.v), x0 + bw - 22, yy + 2); g.textAlign = "left";
        if (i < S_.length - 1){ g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x0 + 22, yy + rh / 2 - 6, bw - 44, 1); } });
    }
    return bh + 30;
  }
  function bList(g, y, L){   // 순위 목록 — 이름(1~2줄) · 작은 설명 · 값 · 막대
    if (!L || !L.items || !L.items.length) return 0;
    var items = L.items.slice(0, L.max || 8), NL = L.wrap2 ? 2 : 1, x00 = MX + 24 + (L.rank !== false ? 40 : 0), nw = function(it){ return CW - 48 - (x00 - MX - 24) - (it.v != null ? 190 : 0); };
    font(g, 800, 28); var hs = items.map(function(it){ var n = nLines(g, (it.f ? it.f + " " : "") + it.n, nw(it), NL); return 18 + n * 34 + (it.s ? 28 : 0) + (it.bar != null ? 10 : 0); });
    var h = 58 + hs.reduce(function(a, b){ return a + b; }, 0) + 4;
    rr(g, MX, y, CW, h, 22, TILE);
    g.fillStyle = SUB; font(g, 800, 24); g.fillText(L.title, MX + 24, y + 38);
    if (L.right){ g.fillStyle = MUT; font(g, 600, 21); g.textAlign = "right"; g.fillText(L.right, W - MX - 24, y + 38); g.textAlign = "left"; }
    var bmax = Math.max.apply(null, items.map(function(it){ return Math.abs(it.bar || 0); }).concat([1e-9])), yy = y + 54;
    items.forEach(function(it, i){
      var x = MX + 24, vx = W - MX - 24, rowH = hs[i];
      if (L.rank !== false){ g.fillStyle = i < 3 ? ACC : MUT; font(g, 800, 26); g.fillText(String(i + 1), x, yy + 32); x += 40; }
      g.fillStyle = INK; font(g, 800, 28); var nh = wrap(g, (it.f ? it.f + " " : "") + it.n, x, yy + 32, nw(it), 34, NL);
      if (it.s){ g.fillStyle = MUT; font(g, 500, 21); wrap(g, it.s, x, yy + nh + 26, CW - 48 - (x - MX - 24) - 150, 24, 1); }
      if (it.v != null){ var vv = typeof it.v === "number" ? pct(it.v) : String(it.v); g.fillStyle = it.vc || (typeof it.v === "number" ? cls(it.v) : INK); font(g, 800, 30); g.textAlign = "right"; g.fillText(vv, vx, yy + 32); g.textAlign = "left"; }
      if (it.v2){ g.fillStyle = MUT; font(g, 600, 20); g.textAlign = "right"; g.fillText(it.v2, vx, yy + 60); g.textAlign = "left"; }
      if (it.bar != null) rr(g, MX + 24, yy + rowH - 12, (CW - 48) * Math.abs(it.bar) / bmax, 6, 3, it.barc || (it.bar >= 0 ? "rgba(214,69,61,.28)" : "rgba(47,111,221,.28)"));
      else if (i < items.length - 1){ g.fillStyle = LINE; g.fillRect(MX + 24, yy + rowH - 4, CW - 48, 1); }
      yy += rowH;
    });
    return h + 24;
  }
  function bImg(g, y, I){   // 화면에서 찍은 카드 그림 — 폭 맞춤 · 너무 길면 아래를 흐리게 자름
    if (!I || !I.c || !I.c.width) return 0;
    var sc = CW / I.c.width, full = I.c.height * sc, hh = Math.min(full, I.max || 1900);
    g.save(); g.shadowColor = "rgba(20,30,60,.10)"; g.shadowBlur = 18; g.shadowOffsetY = 4; rr(g, MX, y, CW, hh, 22, "#fff"); g.restore();
    g.save(); g.beginPath(); if (g.roundRect) g.roundRect(MX, y, CW, hh, 22); else g.rect(MX, y, CW, hh); g.clip();
    g.drawImage(I.c, 0, 0, I.c.width, hh / sc, MX, y, CW, hh);
    if (full > hh){ var fg = g.createLinearGradient(0, y + hh - 140, 0, y + hh); fg.addColorStop(0, "rgba(247,247,245,0)"); fg.addColorStop(1, "rgba(247,247,245,1)"); g.fillStyle = fg; g.fillRect(MX, y + hh - 140, CW, 140); }
    g.restore();
    return hh + 22;
  }
  function bStat(g, y, T){   // 숫자 칸 2~5개 (색 있는 값)
    if (!T || !T.items || !T.items.length) return 0;
    var it = T.items.slice(0, 5), n = it.length, gap = 12, w = (CW - gap * (n - 1)) / n, h = T.title ? 196 : 152, y0 = y;
    if (T.title){ g.fillStyle = SUB; font(g, 800, 24); g.fillText(T.title, MX + 4, y + 30); y0 = y + 44; }
    it.forEach(function(t, i){ var x = MX + i * (w + gap), sel = t.sel; rr(g, x, y0, w, 152, 20, sel ? "#eef2ff" : TILE); if (sel){ g.strokeStyle = "#3b5bdb"; g.lineWidth = 3; g.beginPath(); if (g.roundRect) g.roundRect(x + 1.5, y0 + 1.5, w - 3, 149, 19); else g.rect(x, y0, w, 152); g.stroke(); }
      g.fillStyle = SUB; font(g, 700, 22); wrap(g, t.l, x + 16, y0 + 36, w - 28, 24, 1);
      g.fillStyle = t.c === "up" ? UP : t.c === "dn" ? DN : t.c === "ok" ? "#2f9e44" : INK; var fs = n >= 5 ? 36 : 44; font(g, 800, fs); while (g.measureText(String(t.v)).width > w - 28 && fs > 22){ fs -= 2; font(g, 800, fs); } g.fillText(String(t.v), x + 16, y0 + 92);
      if (t.s){ g.fillStyle = MUT; font(g, 500, 20); wrap(g, t.s, x + 16, y0 + 128, w - 28, 22, 1); } });
    return (T.title ? 44 : 0) + 152 + 24;
  }
  function bNote(g, y, N){   // 글 상자 (정직 경고·설명) — tone: warn | info | dark
    if (!N || !N.t) return 0;
    var tone = N.tone || "info", bg = tone === "warn" ? "#fff4dc" : tone === "dark" ? "#1f2d4d" : "#eef2fa", fg = tone === "dark" ? "#f3f5fa" : INK, tw = CW - 56;
    font(g, 600, 26); var n = nLines(g, N.t, tw, N.max || 4), h = (N.h ? 50 : 22) + n * 36 + 24;
    rr(g, MX, y, CW, h, 20, bg);
    if (N.h){ g.fillStyle = tone === "warn" ? "#b7791f" : tone === "dark" ? "#d9a441" : ACC; font(g, 800, 24); g.fillText(N.h, MX + 28, y + 38); }
    g.fillStyle = fg; font(g, 600, 26); wrap(g, N.t, MX + 28, y + (N.h ? 50 : 22) + 28, tw, 36, N.max || 4);
    return h + 24;
  }
  function draw(C, name){
    var dyn = C.kind === "market" || C.kind === "stock" || C.kind === "screen";
    H = dyn ? 3400 : 1620;
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = ctx2d(c);
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    var d = kst(), y = 70;
    if (C.kind === "market") y = bannerMarket(g, C, name);
    else if (C.kind === "stock") y = bannerStock(g, C, name);
    else if (C.kind === "screen") y = bannerScreen(g, C, name);
    else {
      headLine(g, name, y, MUT, INK, SUB);
      y += 20; g.fillStyle = INK; font(g, 800, 52); y += wrap(g, C.title, MX, y + 52, CW, 60, 2);
      if (C.sub){ g.fillStyle = SUB; font(g, 500, 26); y += wrap(g, C.sub, MX, y + 36, CW, 34, 2) + 6; }
      y += 24;
    }
    var blocks;
    if (C.kind === "screen") blocks = C.blocks || [];
    else if (C.kind === "market") blocks = [["key", C.key], ["note", C.bear], ["note", C.reb], ["world", C.world], ["stars", C.stars], ["heat", C.heat], ["gauge", C.gauge], ["advice", C.advice, name], ["note", C.next], ["kpis", C.kpis2], ["rows", C.themes], ["alloc", C.alloc, false]];
    else if (C.kind === "port") blocks = [["chips", C.chips], ["alloc", C.alloc, true], ["line", C.line], ["kpis", C.kpis], ["rows", C.why, "text"], ["bullets", C.bullets], ["rows", C.sched, "text"]];
    else if (C.kind === "bond") blocks = [["kpis", C.kpis], ["timeline", C.timeline], ["tiles", C.tiles], ["risk", C.risk, C.riskTitle], ["bars", C.cmp], ["bullets", C.bullets]];
    else if (C.kind === "els") blocks = [["chips", C.chips], ["kpis", C.kpis], ["steps", C.steps], ["prob", C.prob], ["tiles", C.tiles], ["bullets", C.bullets]];
    else if (C.kind === "stock") blocks = [["chips", C.chips], ["kpis", C.kpis], ["chart", C.chart], ["glance", C.glance], ["news", C.news], ["advice", C.advice, name], ["fin", C.fin], ["dna5", C.dna], ["anl", C.anl]];
    else if (C.kind === "myels") blocks = [["kpis", C.kpis], ["ua", C.uabars], ["advice", C.advice, name], ["steps", C.steps]];
    else blocks = [["chips", C.chips], ["kpis", C.kpis], ["risk", C.risk], ["bars", C.bars], ["tiles", C.tiles], ["bullets", C.bullets]];
    var FN = {kpis: bKpis, chips: bChips, bars: bBars, bullets: bBullets, events: bEvents, alloc: bAlloc, line: bLine, tiles: bTiles, timeline: bTimeline, steps: bSteps, prob: bProb, rows: bRows, risk: bRisk, hero: bHero, world: bWorld, heat: bHeat, gauge: bGauge, advice: bAdvice, chart: bChart, dna: bDna, anl: bAnl, ua: bUa, glance: bGlance, news: bNews, dna5: bDna5, key: bKey, stars: bStars, fin: bFin, list: bList, stat: bStat, note: bNote, img: bImg};
    var c2 = document.createElement("canvas"); c2.width = W; c2.height = H; var g2 = ctx2d(c2);   // 먼저 재 보고 들어갈 때만 그림
    blocks.forEach(function(b){ if (!b || !b[1]) return; var hh = FN[b[0]](g2, 0, b[1], b[2]) || 0; if (!hh || y + hh > H - 104) return; FN[b[0]](g, y, b[1], b[2]); y += hh; });
    if (dyn && y + 130 < H){   // 내용만큼만 — 아래 빈 화면 없게
      var c3 = document.createElement("canvas"); c3.width = W; c3.height = Math.max(1350, y + 130); var g3 = ctx2d(c3);
      g3.fillStyle = BG; g3.fillRect(0, 0, W, c3.height); g3.drawImage(c, 0, 0, W, y, 0, 0, W, y); c = c3; g = g3; H = c3.height;
    }
    g.fillStyle = LINE; g.fillRect(MX, H - 96, CW, 2);
    g.fillStyle = MUT; font(g, 500, 21);
    wrap(g, (C.note ? C.note + " · " : "") + "참고용 자료 · 과거 성과는 미래 수익을 보장하지 않아요 · 투자 판단과 책임은 본인에게 있어요", MX, H - 58, CW, 28, 2);
    return c;
  }

  /* ───────────── ⭐ 관심종목 · 📌 내 고객 상품 · 🎯 내 ELS → 한 장씩 (10/28 12:50 「관심종목 포함」) ───────────── */
  var OPD = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/opdata/";
  function oj(path){ return gj(OPD + path); }
  var DNAP = null, SIGP = null;
  function dnaOf(sym){ if (!DNAP) DNAP = oj("dna.json").then(function(j){ var m = {}; ((j && j.rows) || []).forEach(function(r){ m[r[0]] = r; }); return m; }).catch(function(){ return {}; }); return DNAP.then(function(m){ return m[sym] || null; }); }
  function sigOf(sym){ if (!SIGP) SIGP = gj(RAWM + "market/sigindex.json").then(function(j){ return (j && j.ix) || {}; }).catch(function(){ return {}; }); return SIGP.then(function(m){ var c = sym.split(".")[0]; return m[sym] || m[c] || null; }); }
  function pxOf(code){ return window.V && V.price ? V.price(code).catch(function(){ return null; }) : Promise.resolve(null); }
  function fullSym(code, p){ if (/^\d{6}$/.test(code)){ return pxOf(code).then(function(){ return code; }); } return Promise.resolve(code); }
  function josa(w){ var c = String(w).slice(-1), k = c.charCodeAt(0); if (k >= 0xAC00 && k <= 0xD7A3) return w + ((k - 0xAC00) % 28 ? "은" : "는"); return w + "은(는)"; }
  function wlItems(){ var W = (window.store && store.wl) || {}; return Object.keys(W).map(function(k){ var w = W[k]; return {kind: "stock", id: w.s || k, nm: w.n || k}; }); }
  function pinItems(){
    var L = []; try { L = JSON.parse(localStorage.getItem("cpin") || "[]") || []; } catch(x) {}
    var E = []; try { E = JSON.parse(localStorage.getItem("elsmy") || "[]") || []; } catch(x) {}
    return L.map(function(p){ return {kind: p.k === "fund" ? "fund" : "bond", k: p.k, id: p.id, nm: p.nm, pin: p}; }).concat(E.map(function(e){ return {kind: "myels", id: e.id, nm: e.nm, it: e}; }));
  }
  // 종목 한 장 (10/28 13:02 「디자인·그림·가독성 · 주가랑 뉴스가 어제꺼」 → 사진 머리 · 실시간 가격(wl_live.json, 10분마다) · 한눈에 4칸 · 오늘 뉴스 · 코멘트 · 점수·증권사)
  // 11/02 「종목 같이 누르니까 안 돼」 — 아이폰 사파리는 같은 사진을 앞서 종목 화면에서(허락 표시 없이) 본 적이 있으면 그 저장본을 써서
  //   그림판이 「오염」돼 그림 파일로 못 꺼냄(SecurityError) → 사진 주소 뒤에 표시를 붙여 늘 새로 받고, 그래도 오염되면 사진 빼고 다시 그림(safeDraw)
  function loadImg(url){ if (url) url += (url.indexOf("?") >= 0 ? "&" : "?") + "chx=1"; return new Promise(function(res){ if (!url) return res(null); var im = new Image(); im.crossOrigin = "anonymous"; var t = setTimeout(function(){ res(null); }, 3500); im.onload = function(){ clearTimeout(t); res(im); }; im.onerror = function(){ clearTimeout(t); res(null); }; im.src = url; }); }
  function shortAbout(t){   // 「○○는 자회사를 통해 한국, 중국…에서 X의 개발·판매에 참여하고 있습니다」 → 「X의 개발·판매를 해요」
    var a = String(t || "").split(/\.\s/)[0].replace(/\s+/g, " ").trim(); if (!a) return "";
    a = a.replace(/^.*?(?:는|은)\s+/, "").replace(/자회사(?:들)?[을를]? 통해\s*/, "");
    var RG = /^(?:(?:한국|중국|미국|일본|캐나다|유럽|미주|중동|아프리카|아시아 태평양|아시아|기타 아시아 지역|기타|대만|인도|전 세계(?:적으로)?|국제적으로|세계적으로|전 세계에서|지역|및|그리고)(?:,|의|에서)?\s*)+/;
    a = a.replace(RG, "");
    a = a.replace(/에 참여하고 있습니다$|을 영위하고 있습니다$|를 영위하고 있습니다$/, function(m){ return /참여/.test(m) ? "을 해요" : "을 해요"; }).replace(/합니다$/, "해요").replace(/있습니다$/, "있어요").replace(/입니다$/, "이에요");
    a = a.replace(/(판매|생산|개발|제조|서비스|유통|마케팅)을 해요$/, function(m, w){ return w + (/[가-힣]/.test(w) && (w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? "을" : "를") + " 해요"; });
    return a.length > 42 ? a.slice(0, 41) + "…" : a;
  }
  function mkStock(code, nm){
    code = String(code || ""); if (/^\d{6}\.K[SQ]$/.test(code)) code = code.slice(0, 6);
    var ks = /^\d{6}$/.test(code) ? [code + ".KS", code + ".KQ"] : [code];
    return Promise.all([pxOf(code), Promise.all(ks.map(function(k){ return oj("d/" + k + ".json"); })), Promise.all(ks.map(function(k){ return oj("e/" + k + ".json"); })), Promise.all(ks.map(dnaOf)), Promise.all(ks.map(sigOf)), gj("archive/x/live_kr.json" + q()), gj("archive/x/live_us_pre.json" + q()), window.__pbbrief ? __pbbrief() : null, gj("archive/x/wl_live.json" + q()), Promise.all(ks.map(function(k){ return oj("m/" + k + ".json"); }))]).then(function(r){
      var P = r[0], Dd = r[1].filter(Boolean)[0] || {}, E = r[2].filter(Boolean)[0] || {}, DN = r[3].filter(Boolean)[0], SG = r[4].filter(Boolean)[0], L = r[5], U = r[6], PB = r[7], WLv = ((r[8] || {}).q || {})[code], MD = r[9].filter(Boolean)[0] || {};
      if (!P && !WLv) return null;
      P = P || [WLv.t.slice(0, 10), WLv.p, WLv.prev, WLv.p, WLv.p, "", []];
      var kr = /^\d{6}$/.test(code), cur_ = kr ? "원" : (Dd.currency === "USD" || !Dd.currency ? "$" : " " + Dd.currency);
      var last = +P[1], prev = +P[2], hi = +P[3], lo = +P[4], wk = (P[6] || []).slice(), asof = P[0], live = false;
      var closed = false;
      if (WLv && WLv.p && WLv.t && WLv.t.slice(0, 10) >= String(P[0])){ last = +WLv.p; prev = WLv.prev ? +WLv.prev : prev; asof = WLv.t;
        var ago = (kst() - new Date(WLv.t.replace(" ", "T") + ":00Z")) / 60e3; live = ago < 45; closed = !live; }
      else if (kr && L && L.date === today() && P[0] < today()){
        var LV = {}; [].concat(L.value || [], L.movers || [], [].concat.apply([], (L.sectors || []).map(function(x){ return x.big || []; })), [].concat.apply([], (L.themes || []).map(function(x){ return x.lead || []; })), [].concat.apply([], (L.strong || []).map(function(x){ return x.lead || []; }))).forEach(function(x){ if (x && x.s) LV[x.s.split(".")[0]] = x; });
        var lv = LV[code]; if (lv && lv.p){ last = +lv.p; prev = lv.r != null ? last / (1 + lv.r / 100) : +P[1]; asof = today() + " " + (L.t || ""); live = true; }
      }
      hi = Math.max(hi, last); lo = Math.min(lo, last);
      if (wk.length) wk[wk.length - 1] = last;
      var d1 = prev ? (last / prev - 1) * 100 : null, r4 = wk.length > 5 ? (last / wk[wk.length - 5] - 1) * 100 : null, r13 = wk.length > 14 ? (last / wk[wk.length - 14] - 1) * 100 : null, r52 = wk.length >= 20 ? (last / wk[0] - 1) * 100 : null;
      var fromHi = hi ? (last / hi - 1) * 100 : null, posR = hi > lo ? (last - lo) / (hi - lo) * 100 : null;
      var fmtP = function(v){ return kr ? Math.round(v).toLocaleString() + "원" : (cur_ === "$" ? "$" + (+v).toFixed(2) : (+v).toFixed(2) + cur_); };
      var an = Dd.analyst || {}, tgt = an.target_mean, up = tgt && last ? (tgt / last - 1) * 100 : null;
      var mk = null; if (kr && L && L.date === today()){ var ix = (L.index || []).filter(function(x){ return x.name === "코스피"; })[0]; if (ix) mk = {n: "코스피", v: ix.chg}; }
      if (!kr && U && U.date === today()){ var es = (U.fut || []).filter(function(f){ return f.s === "ES=F"; })[0]; if (es) mk = {n: "S&P500 선물", v: es.chg}; }
      if (closed && !kr) mk = null;
      var earn = ((E.cal || {}).earn || []).filter(function(d){ return d >= today(); })[0];
      var tags = SG && SG.tags ? SG.tags.split("").filter(function(c){ return c.trim(); }) : [];
      var TAGN = {"☕": "☕ 컵 모양(돌파 대기)", "📈": "📈 갭 돌파", "🐋": "🐋 큰손 매수", "🤫": "🤫 조용한 매집", "🎯": "🎯 집중"};
      var nmS = nm || (Dd.ticker || {}).name || code;
      // 한눈에 4칸
      var trend = r13 == null ? null : r13 > 8 && (r4 == null || r4 > -5) ? ["📈", "상승 흐름", "석 달 " + pct(r13), UP] : r13 < -8 ? ["📉", "하락 흐름", "석 달 " + pct(r13), DN] : ["➡️", "옆걸음", "석 달 " + pct(r13), "#8a94a8"];
      var place = posR == null ? null : posR >= 80 ? ["🔝", "1년 높은 쪽", "최고가 " + pct(fromHi), UP] : posR <= 30 ? ["🔻", "1년 낮은 쪽", "최고가 " + pct(fromHi), DN] : ["📍", "1년 가운데", "최고가 " + pct(fromHi), "#8a94a8"];
      var val = DN && DN[3] != null ? (DN[3] >= 70 ? ["💰", "싼 편", "이익 대비 · " + DN[3] + "점", "#2f9e44"] : DN[3] <= 30 ? ["💸", "비싼 편", "이익 대비 · " + DN[3] + "점", UP] : ["⚖️", "보통", "이익 대비 · " + DN[3] + "점", "#8a94a8"]) : (Dd.pe ? ["⚖️", "PER " + (+Dd.pe).toFixed(1) + "배", "이익 대비 가격", "#8a94a8"] : null);
      var buyN = (an.strong_buy || 0) + (an.buy || 0), sellN = (an.sell || 0) + (an.strong_sell || 0);
      var pro = an.n_analysts ? (buyN / an.n_analysts >= 0.7 ? ["👍", "매수 우세", an.n_analysts + "곳 중 " + buyN + "곳", "#2f9e44"] : sellN / an.n_analysts >= 0.3 ? ["👎", "매도 많음", an.n_analysts + "곳 중 " + sellN + "곳", UP] : ["🤝", "의견 갈림", an.n_analysts + "곳", "#8a94a8"]) : null;
      var glance = [trend, place, val, pro].filter(Boolean);
      // 뉴스
      var news = WLv && WLv.news && WLv.news.length ? WLv.news.slice(0, 3).map(function(n){ var d = String(n.d || ""); return {t: n.t, s: (n.src || "") + (d.length >= 8 ? " · " + (d.slice(0, 8) === today().replace(/-/g, "") ? "오늘 " + d.slice(8, 10) + ":" + d.slice(10, 12) : d.slice(4, 6) + "/" + d.slice(6, 8)) : "")}; }) : null;
      // 📌 PB 코멘트
      var read = "", plan = [], watch = [];
      if (d1 != null){ var rel = mk ? d1 - mk.v : null; read = josa(nmS) + " " + (live ? "오늘 " : closed && !kr ? "지난밤 미국에서 " : "최근 거래일 ") + pct(d1) + (mk ? " — " + mk.n + "(" + pct(mk.v) + ")보다 " + (rel >= 0.5 ? "강해요" : rel <= -0.5 ? "약해요" : "비슷해요") : "") + ". "; }
      if (posR != null) read += posR >= 80 ? "1년 중 높은 쪽(최고가 대비 " + pct(fromHi) + ")이라 흐름은 좋지만 많이 오른 자리예요." : posR <= 30 ? "1년 중 낮은 쪽(최고가 대비 " + pct(fromHi) + ")이에요 — 싸 보이지만 내림이 멈췄는지 먼저 확인할 때예요." : "1년 가격 범위의 가운데쯤이에요.";
      if (r4 != null && r13 != null) read += " 한 달 " + pct(r4) + " · 석 달 " + pct(r13) + ".";
      if (r13 != null && r13 > 8 && (r4 == null || r4 > -5)) plan.push("흐름이 살아 있어요 — 들고 계시면 유지, 새로 담는다면 쉬어 가는 날에 나눠서.");
      else if (r13 != null && r13 < -8) plan.push("석 달째 내리는 흐름이에요 — 비중이 크면 일부 줄이고, 새로 담는 건 반등이 확인된 뒤에.");
      else if (r4 != null && r4 < -15) plan.push("한 달 새 크게 빠졌어요 — 한 번에 사기보다 2~3번 나눠서, 정한 비중 안에서만.");
      else plan.push("방향이 뚜렷하지 않아요 — 서두르지 말고 정한 비중 안에서만.");
      if (up != null && an.n_analysts) plan.push("증권사 " + an.n_analysts + "곳 평균 목표가 " + fmtP(tgt) + " — 지금보다 " + pct(up) + (up > 20 ? ", 여유가 있는 편이에요." : up < 0 ? ", 이미 넘어섰어요." : "."));
      if (earn) watch.push([earn === today() ? "오늘" : md(earn), "실적 발표 — 결과에 따라 크게 움직일 수 있어요"]);
      liveWatch((PB && PB.advice && PB.advice.watch) || []).slice(0, 2).forEach(function(w){ if (watch.length < 3) watch.push(w); });
      var tw = WLv && WLv.kr && WLv.kr.t && WLv.kr.t.slice(0, 10) === today() ? WLv.kr : null;
      if (tw){ read = "한국 본주 " + josa(tw.n) + " 지금(" + tw.t.slice(11, 16) + ") " + pct(tw.chg) + " — 오늘 밤 미국 주가도 이 흐름을 따라갈 가능성이 커요. 미국 상장 " + code + "는 " + read.replace(/^.*?(지난밤|오늘|최근 거래일)/, "$1"); }
      var kp = [{l: "한 달", v: pct(r4)}, {l: "석 달", v: pct(r13)}, wk.length >= 20 ? {l: wk.length >= 48 ? "1년" : "상장 후", v: pct(r52)} : {l: "최고가 대비", v: pct(fromHi)}, {l: "목표가까지", v: up != null ? pct(up) : "–"}];
      var top = {lab: live ? "지금 " + (asof.length > 10 ? asof.slice(11, 16) : "") + " · 실시간" : closed && !kr ? md(asof) + " 미국 마감 가격" : md(asof) + " 종가", price: fmtP(last), chg: d1,
        twin: tw ? "🇰🇷 한국 본주 " + tw.n + " 지금 " + Math.round(tw.p).toLocaleString() + "원 " + pct(tw.chg) : mk ? (mk.n + " " + pct(mk.v) + " 대비 " + (d1 - mk.v >= 0.5 ? "강해요 💪" : d1 - mk.v <= -0.5 ? "약해요" : "비슷해요")) : ""};
      var about = shortAbout(Dd.business_summary_ko);
      var finR = (Dd.financials || []).filter(function(x){ return x.revenue; }).slice(-4).map(function(x){ return {y: String(x.period).slice(0, 4), rev: x.revenue, op: x.operating_income}; });
      var krw = kr || (finR.length && Math.max.apply(null, finR.map(function(r){ return r.rev; })) > 3e12);
      var ffmt = function(v){ var a = Math.abs(v), sg = v < 0 ? "−" : ""; return krw ? (a >= 1e12 ? sg + (a / 1e12).toFixed(a >= 1e13 ? 0 : 1) + "조" : sg + Math.round(a / 1e8).toLocaleString() + "억") : (a >= 1e9 ? sg + "$" + (a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + "B" : sg + "$" + Math.round(a / 1e6) + "M"); };
      var fl = finR[finR.length - 1], fp = finR[finR.length - 2];
      var fin = finR.length >= 3 ? {rows: finR, fmt: ffmt, head: fl && fp ? "매출 " + pct((fl.rev / fp.rev - 1) * 100, 0) + (fl.op != null ? " · 이익률 " + Math.round(fl.op / fl.rev * 100) + "%" : "") : ""} : null;
      var dna = DN ? [{n: "성장", v: DN[1]}, {n: "수익성", v: DN[2]}, {n: "싸다", v: DN[3]}, {n: "주가 힘", v: DN[4]}, {n: "전문가", v: DN[5]}].filter(function(x){ return x.v != null; }) : null;
      var anl = an.n_analysts ? {n: an.n_analysts, sb: an.strong_buy || 0, b: an.buy || 0, h: an.hold || 0, s: sellN, tgt: tgt, up: up, lo: an.target_low, hi: an.target_high, last: last, fmt: fmtP} : null;
      return loadImg(MD.photo).then(function(img){
        var ind = (Dd.industry_ko || Dd.industry || "") + " " + nmS, EM = [[/반도체|메모리|hynix|하이닉스|Semicon/i, "💾"], [/자동차|Auto/i, "🚗"], [/배터리|2차전지|리튬|Albemarle|화학/i, "🔋"], [/바이오|제약|헬스|Pharma|Bio/i, "🧬"], [/은행|금융|보험|Bank|Financ/i, "🏦"], [/조선|해운|Ship/i, "🚢"], [/방산|항공|우주|Aero|Space|Defense/i, "🚀"], [/인터넷|소프트|플랫폼|Software|Internet|Meta|게임/i, "💻"], [/통신|네트워크|Network|Arista|Telecom/i, "📡"], [/에너지|정유|석유|Oil|Energy|전력|유틸/i, "⚡"], [/건설|Construction/i, "🏗️"], [/화장품|소비|유통|Retail|식품/i, "🛍️"], [/ETF|지수/i, "📊"]];
        var emo = "🏢"; for (var ei = 0; ei < EM.length; ei++) if (EM[ei][0].test(ind)){ emo = EM[ei][1]; break; }
        var SC = {"💾": "chip", "🚗": "car", "🔋": "battery", "🧬": "dna", "🏦": "bank", "🚢": "ship", "🚀": "rocket", "💻": "net", "📡": "net", "⚡": "energy", "🏗️": "build", "🛍️": "shop", "📊": "chart"};
        return {kind: "stock", emoji: emo, scene: SC[emo] || "chart", top: top, about: about, fin: fin, title: nmS + (kr ? "" : " · " + code), sub: [kr ? code : "", Dd.industry_ko || "", Dd.market_cap ? "시총 " + (kr ? Math.round(Dd.market_cap / 1e12).toLocaleString() + "조원" : "$" + Math.round(Dd.market_cap / 1e9).toLocaleString() + "B") : ""].filter(Boolean).join(" · "),
          img: img, live: live, asof: asof, chips: tags.map(function(t){ return TAGN[t] || ""; }).filter(Boolean),
          kpis: kp, chart: wk.length > 10 ? {v: wk, hi: hi, lo: lo, last: last, fmt: fmtP} : null, glance: glance.length >= 3 ? glance : null, news: news ? {title: "📰 최근 뉴스", items: news} : null,
          dna: dna && dna.length >= 4 ? dna : null, anl: anl,
          advice: {title: "이 종목, 이렇게 봐요", maxRead: 5, read: read.trim(), watch: watch.slice(0, 3), plan: plan.slice(0, 2)},
          note: (live ? "가격 " + asof.slice(5, 16).replace("-", "/") + " 기준(10~15분 늦을 수 있음) · " : closed && !kr ? "가격 " + asof.slice(5, 16).replace("-", "/") + " 미국 마감 기준 · " : "가격 " + md(asof) + " 종가 기준 · ") + "개별 종목 정보는 참고용이에요 · 매수·매도 권유가 아니에요"};
      });
    });
  }
  function bGlance(g, y, G){
    if (!G || !G.length) return 0;
    var n = G.length, gap = 12, w = (CW - gap * (n - 1)) / n, h = 168;
    G.forEach(function(x, i){ var xx = MX + i * (w + gap); rr(g, xx, y, w, h, 20, TILE); g.fillStyle = x[3]; g.fillRect(xx, y + 20, 6, h - 40);
      font(g, 600, 46); g.fillStyle = INK; g.fillText(x[0], xx + 22, y + 62);
      g.fillStyle = x[3] === "#8a94a8" ? INK : x[3]; font(g, 800, 30); wrap(g, x[1], xx + 22, y + 108, w - 34, 32, 1);
      g.fillStyle = MUT; font(g, 500, 20); wrap(g, x[2], xx + 22, y + 142, w - 34, 22, 1); });
    return h + 24;
  }
  function bNews(g, y, N){
    if (!N || !N.items || !N.items.length) return 0;
    var items = N.items, h = 46; font(g, 700, 26); items.forEach(function(it){ h += nLines(g, it.t, CW - 60, 2) * 34 + 38; }); h += 6;
    rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText(N.title, MX + 22, y + 32);
    var yy = y + 46;
    items.forEach(function(it, i){ g.fillStyle = INK; font(g, 700, 26); yy += wrap(g, it.t, MX + 22, yy + 28, CW - 60, 34, 2); g.fillStyle = MUT; font(g, 500, 20); g.fillText(it.s, MX + 22, yy + 22); yy += 38;
      if (i < items.length - 1){ g.fillStyle = LINE; g.fillRect(MX + 22, yy - 8, CW - 44, 1); } });
    return h + 24;
  }
  function bDna5(g, y, D){   // 다섯 점수 — 작은 원형 게이지 5개
    if (!D || !D.length) return 0;
    var n = D.length, w = CW / n, h = 196; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("다섯 가지 점수 (100점 만점 · 같은 시장 종목과 비교)", MX + 22, y + 32);
    D.forEach(function(d, i){ var cx = MX + w * i + w / 2, cy = y + 112, R = 46, c = d.v >= 70 ? "#2f9e44" : d.v >= 40 ? "#d9a441" : "#d6453d";
      g.lineWidth = 12; g.strokeStyle = "#eef0f4"; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = c; g.lineCap = "round"; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d.v / 100); g.stroke(); g.lineCap = "butt";
      g.fillStyle = c; font(g, 800, 30); g.textAlign = "center"; g.fillText(String(d.v), cx, cy + 11); g.fillStyle = INK; font(g, 700, 22); g.fillText(d.n, cx, y + 184); g.textAlign = "left"; });
    return h + 24;
  }
  // 📌 담은 채권·펀드 → 상품 한 장 (products.json 에서 원본 찾기)
  function mkPin(it){
    return gj("archive/x/products.json" + q()).then(function(D){
      D = D || {}; var o = null, k = it.k;
      if (k === "krw") o = (D.krw || []).filter(function(b){ return b.code === it.id; })[0];
      else if (k === "fund") o = (D.funds || []).filter(function(f){ return f.c === it.id; })[0];
      else if (k === "ust" || k === "aud") o = ((D[k] || {}).items || []).filter(function(b){ return b.name === it.id; })[0];
      if (!o) return null;
      return mkProduct({k: k, o: o});
    });
  }
  // 🎯 내 ELS 지금 어디쯤 (관제탑 계산 그대로)
  function mkMyEls(it){
    var E = window.__elsMy; if (!E) return Promise.resolve(null);
    return E.load().then(function(){ var qk = E.parseKey(it.key); return Promise.all(qk.ua.map(E.epx)).then(function(ss){
      if (ss.some(function(x){ return !x; })) return null;
      var G = E.align(ss); G.K = G.C.map(E.sparse); var M = E.monitor(it, G); if (!M || M.wait) return null;
      var dt = function(t){ return new Date(t * 864e5).toISOString().slice(0, 10); };
      if (M.done) return {kind: "myels", title: it.nm, sub: "내 ELS · " + (M.done.k + 1) + "차 평가(" + M.done.d + ")에 조기상환 조건 충족", kpis: [{l: "결과", v: "상환 조건 충족", neutral: true}], note: "실제 상환은 증권사 공지로 확인하세요"};
      var ua = qk.ua, bars = qk.bars, nx = M.next;
      var dd = nx ? Math.round(nx.t - Date.parse(today() + "T00:00:00Z") / 864e5) : null;
      var items = ua.map(function(n, i){ return {n: n, v: (M.cur[i] * 100)}; });
      var worst = Math.min.apply(null, items.map(function(x){ return x.v; })), gap = nx ? worst - nx.bar : null;
      var read = "가장 많이 빠진 기초자산이 처음 가격의 " + worst.toFixed(0) + "%예요. " + (nx ? (gap >= 0 ? "다음 평가 기준(" + nx.bar + "%)보다 " + gap.toFixed(0) + "%p 위라 지금 그대로면 " + (nx.k + 1) + "차에 상환돼요." : "다음 평가 기준(" + nx.bar + "%)까지 " + (-gap).toFixed(0) + "%p 모자라요 — 남은 평가에서 회복을 기다리는 구간이에요.") : "");
      if (qk.ki != null) read += M.kt ? " 낙인(" + qk.ki + "%)에 한 번 닿았어요 — 만기에 마지막 기준을 넘어야 원금이 지켜져요." : " 낙인(" + qk.ki + "%)까지는 " + (worst - qk.ki).toFixed(0) + "%p 여유가 있어요.";
      return {kind: "myels", title: it.nm, sub: "내 ELS 지금 위치 · 가입 기준 " + M.base + " · 만기 " + M.mat,
        kpis: [{l: "다음 평가", v: nx ? "D-" + Math.max(0, dd) : "–", s: nx ? (nx.k + 1) + "차 · " + dt(nx.t).slice(5).replace("-", "/") : "", neutral: true}, {l: "평가 기준", v: nx ? nx.bar + "%" : "–", neutral: true}, {l: "가장 약한 자산", v: worst.toFixed(0) + "%", neutral: true}],
        uabars: {items: items, bar: nx ? nx.bar : null, ki: qk.ki}, steps: {bars: bars, ki: qk.ki},
        advice: {title: "내 ELS, 이렇게 봐요", read: read, watch: nx ? [[dt(nx.t).slice(5).replace("-", "/"), (nx.k + 1) + "차 평가 — 모두 " + nx.bar + "% 위면 상환"]] : [], plan: [gap != null && gap >= 5 ? "지금은 여유 있게 상환 쪽이에요 — 그대로 지켜보면 돼요." : gap != null && gap >= 0 ? "기준 바로 위예요 — 평가일까지 흔들릴 수 있어요." : "당장 상환은 어려워요 — 다음 평가들과 낙인 여유를 같이 보세요."]},
        note: "과거·현재 가격으로 계산한 위치예요 · 실제 상환은 증권사 공지로 확인하세요"};
    }); }).catch(function(){ return null; });
  }
  // 그림 블록: 1년 주간 차트 · 다섯 가지 점수 · 증권사 의견 · 기초자산 위치
  function bChart(g, y, Cc){
    if (!Cc) return 0;
    var h = 300; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("최근 1년 흐름 (주간)", MX + 22, y + 32);
    var v = Cc.v, x0 = MX + 22, x1 = W - MX - 150, y0 = y + 60, y1 = y + h - 40, mn = Math.min(Cc.lo, Math.min.apply(null, v)), mx = Math.max(Cc.hi, Math.max.apply(null, v)); if (mx === mn) mx = mn + 1;
    var X = function(i){ return x0 + (x1 - x0) * i / (v.length - 1); }, Y = function(p){ return y1 - (p - mn) / (mx - mn) * (y1 - y0); };
    var col = v[v.length - 1] >= v[0] ? UP : DN;
    g.beginPath(); v.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.lineTo(x1, y1); g.lineTo(x0, y1); g.closePath(); g.fillStyle = col === UP ? "rgba(214,69,61,.10)" : "rgba(47,111,221,.10)"; g.fill();
    g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = "round"; g.beginPath(); v.forEach(function(p, i){ i ? g.lineTo(X(i), Y(p)) : g.moveTo(X(i), Y(p)); }); g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(X(v.length - 1), Y(v[v.length - 1]), 9, 0, 7); g.fill();
    font(g, 600, 21); g.textAlign = "left";
    [[Cc.hi, "1년 최고 ", "#8a94a8"], [Cc.lo, "1년 최저 ", "#8a94a8"]].forEach(function(z){ g.strokeStyle = "#e1e4ea"; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x0, Y(z[0])); g.lineTo(x1, Y(z[0])); g.stroke(); g.setLineDash([]); g.fillStyle = z[2]; g.fillText(z[1] + Cc.fmt(z[0]), x1 + 12, Y(z[0]) + 7); });
    g.fillStyle = col; font(g, 800, 22); g.fillText("지금 " + Cc.fmt(Cc.last), x1 + 12, Math.min(Math.max(Y(Cc.last) + 7, Y(Cc.hi) + 34), Y(Cc.lo) - 20));
    return h + 24;
  }
  function bDna(g, y, D){
    if (!D || !D.length) return 0;
    var h = 40 + D.length * 44 + 10; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("다섯 가지 점수 (0~100, 같은 시장 종목과 비교)", MX + 22, y + 32);
    D.forEach(function(d, i){ var yy = y + 44 + i * 44; g.fillStyle = INK; font(g, 700, 25); g.fillText(d.n, MX + 22, yy + 26);
      var bx = MX + 170, bw = CW - 170 - 100; g.fillStyle = "#eef0f4"; rr(g, bx, yy + 8, bw, 22, 11, "#eef0f4"); var c = d.v >= 70 ? "#2f9e44" : d.v >= 40 ? "#d9a441" : "#d6453d"; rr(g, bx, yy + 8, Math.max(22, bw * d.v / 100), 22, 11, c);
      g.fillStyle = c; font(g, 800, 26); g.textAlign = "right"; g.fillText(String(d.v), W - MX - 22, yy + 28); g.textAlign = "left"; });
    return h + 24;
  }
  function bAnl(g, y, A){
    if (!A) return 0;
    var h = 190; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("증권사 의견 " + A.n + "곳", MX + 22, y + 32);
    var tot = A.sb + A.b + A.h + A.s || 1, x = MX + 22, bw = CW - 44, parts = [[A.sb, "적극 매수", "#1f7a3a"], [A.b, "매수", "#2f9e44"], [A.h, "보유", "#d9a441"], [A.s, "매도", "#d6453d"]];
    parts.forEach(function(p_){ var w = bw * p_[0] / tot; if (w <= 0) return; g.fillStyle = p_[2]; g.fillRect(x, y + 50, w, 30); if (w > 70){ g.fillStyle = "#fff"; font(g, 700, 20); g.fillText(p_[1] + " " + p_[0], x + 8, y + 72); } x += w; });
    if (A.tgt){ var lo = A.lo || A.tgt, hi = A.hi || A.tgt, mn = Math.min(lo, A.last), mx = Math.max(hi, A.last), X = function(v){ return MX + 40 + (CW - 80) * (v - mn) / ((mx - mn) || 1); };
      g.strokeStyle = "#dfe3ea"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(X(lo), y + 122); g.lineTo(X(hi), y + 122); g.stroke();
      g.fillStyle = "#3b5bdb"; g.beginPath(); g.arc(X(A.tgt), y + 122, 11, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(X(A.last), y + 122, 9, 0, 7); g.fill();
      font(g, 600, 20); g.fillStyle = MUT; g.fillText("목표가 범위 " + A.fmt(lo) + " ~ " + A.fmt(hi), MX + 22, y + 170);
      g.textAlign = "right"; g.fillStyle = "#3b5bdb"; font(g, 800, 22); g.fillText("● 평균 " + A.fmt(A.tgt) + " (" + pct(A.up) + ")   ", W - MX - 22 - 130, y + 170); g.fillStyle = INK; g.fillText("● 지금", W - MX - 22, y + 170); g.textAlign = "left"; }
    return h + 24;
  }
  function bUa(g, y, U_){
    if (!U_ || !U_.items) return 0;
    var items = U_.items, h = 76 + items.length * 64 + 20; rr(g, MX, y, CW, h, 20, TILE);
    g.fillStyle = SUB; font(g, 700, 24); g.fillText("기초자산 지금 위치 (처음 가격 = 100)", MX + 22, y + 32);
    var bx = MX + 230, bw = CW - 230 - 120, lo = Math.min(U_.ki != null ? U_.ki - 5 : 50, Math.min.apply(null, items.map(function(x){ return x.v; })) - 5), hi = Math.max(120, Math.max.apply(null, items.map(function(x){ return x.v; })) + 5), X = function(v){ return bx + bw * (v - lo) / (hi - lo); };
    items.forEach(function(it, i){ var yy = y + 76 + i * 64; g.fillStyle = INK; font(g, 700, 25); wrap(g, it.n, MX + 22, yy + 32, 200, 28, 1);
      g.fillStyle = "#eef0f4"; g.fillRect(bx, yy + 16, bw, 24); var c = U_.bar != null && it.v >= U_.bar ? "#2f9e44" : U_.ki != null && it.v < U_.ki ? UP : "#d9a441"; g.fillStyle = c; g.fillRect(bx, yy + 16, Math.max(4, X(it.v) - bx), 24);
      g.fillStyle = c; font(g, 800, 26); g.textAlign = "right"; g.fillText(it.v.toFixed(0) + "%", W - MX - 22, yy + 36); g.textAlign = "left"; });
    var yb = y + 74, ye = y + h - 14;
    [[U_.bar, "#3b5bdb", "평가 기준 "], [U_.ki, UP, "낙인 "], [100, "#9aa0ab", ""]].forEach(function(z){ if (z[0] == null) return; g.strokeStyle = z[1]; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(X(z[0]), yb); g.lineTo(X(z[0]), ye); g.stroke(); g.setLineDash([]); if (z[2]){ g.fillStyle = z[1]; font(g, 700, 19); g.textAlign = "center"; g.fillText(z[2] + z[0], X(z[0]), yb - 8); g.textAlign = "left"; } });
    return h + 24;
  }

  // 고르기 창: 시황만 / 관심종목 포함
  function chooser(){
    var old = document.getElementById("opch"); if (old) old.remove();
    var W_ = wlItems(), P_ = pinItems(), all = W_.concat(P_);
    var box = document.createElement("div"); box.id = "opch";
    var row = function(it, i){ var ic = it.kind === "stock" ? "⭐" : it.kind === "myels" ? "🎯" : it.kind === "fund" ? "📦" : "🏦"; return '<label class="opc-r"><input type="checkbox" data-i="' + i + '"><span>' + ic + '</span><b>' + String(it.nm).replace(/[<>&]/g, "").slice(0, 26) + '</b><small>' + (it.kind === "stock" ? it.id : it.kind === "myels" ? "내 ELS" : it.kind === "fund" ? "펀드" : "채권") + '</small></label>'; };
    box.innerHTML = '<div class="opc-s"><h3>📨 보내기</h3>' +
      '<label class="opc-n">✍️ 보내는 사람 <input id="opcnm" maxlength="30" placeholder="내 이름 (예: 김OO PB · 비워도 돼요)" value="' + String(ls("pbname") || "").replace(/[&<>"]/g, "") + '"></label>' + cliHTML() +
      '<button class="opc-b main" data-m="mkt">📊 시황만 <small>시장 한 장</small></button>' +
      '<button class="opc-b" data-m="pick">⭐ 종목·상품 고르기 <small>고른 종목·상품 한 장씩 · 시황은 넣어도 빼도 돼요</small></button>' +
      '<div id="opcl" hidden>' + (all.length ? '<label class="opc-wm"><span>📊 시황 한 장도 같이 보내기</span><input type="checkbox" role="switch" id="opcwm"' + (ls("opc_wm") === "0" ? "" : " checked") + '><i></i></label><div class="opc-h"><span>보낼 것 고르기</span><button type="button" data-all="1">전체</button></div><div class="opc-list">' + all.map(row).join("") + '</div><button class="opc-go" id="opcgo" disabled>골라 주세요</button>' :
        '<p class="note">⭐ 관심종목이나 📌 담아 둔 상품이 아직 없어요. 종목 화면의 ☆, 상품 카드의 「📌 담아 두기」, ELS 관제탑으로 담아 주세요.</p>') + '</div>' +
      '<button class="opc-x" data-x="1">닫기</button></div>';
    document.body.appendChild(box); cliBind(box);
    // 11/02 진짜 원인: 「📊 시황 한 장도 같이」 스위치도 체크박스라 고른 목록에 빈 항목으로 끼어들어 → 만들기 첫 줄에서 오류로 멈춤(시황만·종목 화면에서 보내기는 됨)
    var sel = function(){ return [].filter.call(box.querySelectorAll('input[type=checkbox][data-i]'), function(c){ return c.checked; }).map(function(c){ return all[+c.dataset.i]; }).filter(Boolean); };
    var withM = function(){ var c = document.getElementById("opcwm"); return !c || c.checked; };
    var upd = function(){ var b = document.getElementById("opcgo"); if (!b) return; var n = sel().length, wm = withM(); b.disabled = !n; b.textContent = n ? (wm ? "시장 한 장 + " + n + "장 = " + (n + 1) + "장 만들기" : n + "장만 만들기 (시황 없이)") : "골라 주세요"; };
    box.addEventListener("change", function(ev){ if (ev.target && ev.target.id === "opcwm") ls("opc_wm", ev.target.checked ? "1" : "0"); upd(); });
    var nmI = document.getElementById("opcnm"); if (nmI) nmI.addEventListener("input", function(){ ls("pbname", nmI.value.trim().slice(0, 30)); });
    box.addEventListener("click", function(ev){
      var t = ev.target; if (t === box || t.closest("[data-x]")){ box.remove(); return; }
      var m = t.closest("[data-m]"); if (m){ if (m.dataset.m === "mkt"){ box.remove(); go(null, true); } else { document.getElementById("opcl").hidden = false; m.classList.add("on"); } return; }
      if (t.closest("[data-all]")){ var cs = box.querySelectorAll('input[type=checkbox][data-i]'), on = [].some.call(cs, function(c){ return !c.checked; }); [].forEach.call(cs, function(c){ c.checked = on; }); upd(); return; }
      if (t.closest("#opcgo")){ var L = sel(), wm = withM(); box.remove(); goMany(L, wm); }
    });
  }
  // 🔍 종목리포트 화면에서 그 종목 한 장만 바로 (10/28 14:25)
  document.addEventListener("click", function(ev){ var b = ev.target.closest && ev.target.closest("[data-opstk]"); if (!b) return; ev.stopPropagation(); ask("이 종목 한 장 보내기", function(){ goMany([{kind: "stock", id: b.dataset.opstk, nm: b.dataset.nm || ""}], false); }); }, true);
  // 🔧 11/02 보내기 진단 — 어느 단계에서 막히는지 화면에 그대로 보여 줌 (사진 한 장이면 원인을 바로 앎)
  var DG = [];
  function dgLive(){ var o = document.getElementById("oplive"); if (!o) return; o.innerHTML = '<pre style="margin:0;font:inherit;white-space:pre-wrap;color:#e8e8e8">' + esc0("📨 만드는 중 · 앱 " + (window.APPV || "?") + "\n" + DG.slice(-6).join("\n")) + '</pre>'; }
  // 진단을 사용자 화면 캡처 없이 받기 위해 익명 진단 주제로도 보냄 (앱 버전·기기·단계 기록만 · 개인 정보 없음)
  var DGT = "chkchp-ch-diag-p4k9", dgSid = Math.random().toString(36).slice(2, 8), dgTm = null;
  function dgSend(){ dgTm = null; try { fetch("https://ntfy.sh/" + DGT, {method: "POST", keepalive: true, body: JSON.stringify({sid: dgSid, v: window.APPV || "", ua: (navigator.userAgent.match(/OS [\d_]+|Android [\d.]+/) || [""])[0] + (navigator.standalone ? " 홈앱" : ""), log: DG.slice(-25)})}).catch(function(){}); } catch(x) {} }
  function dg(m){ var d = new Date(); setTimeout(dgLive, 0); if (!dgTm) dgTm = setTimeout(dgSend, DG.length ? 700 : 0); DG.push(("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2) + ":" + ("0" + d.getSeconds()).slice(-2) + " " + m); if (DG.length > 40) DG.shift(); try { localStorage.setItem("opdiag", DG.join("\n")); } catch(x) {} }
  function dgShow(head){ var lv0 = document.getElementById("oplive"); if (lv0) lv0.remove(); var o = document.getElementById("opdiag"); if (o) o.remove(); o = document.createElement("div"); o.id = "opdiag"; o.className = "no-clp"; o.setAttribute("data-xc", "1"); o.setAttribute("data-cz", "done");
    o.style.cssText = "position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 80px);z-index:100010;background:#111;color:#e8e8e8;border:2px solid #fee500;border-radius:12px;padding:10px 12px;font:12px/1.45 monospace;max-height:50vh;overflow:auto;white-space:pre-wrap";
    o.innerHTML = '<pre style="margin:0;font:inherit;white-space:pre-wrap;color:#e8e8e8">' + esc0("🔧 " + head + "\n앱 " + (window.APPV || "?") + " · " + (navigator.userAgent.match(/OS [\d_]+/) || [""])[0] + "\n" + DG.join("\n") + "\n\n(이 화면을 캡처해 보내 주세요 · 누르면 닫힘)") + '</pre>';
    o.onclick = function(){ o.remove(); }; document.body.appendChild(o); }
  function goMany(L, withMkt){ L = (L || []).filter(Boolean); return goMany0(L, withMkt); }
  function goMany0(L, withMkt){   // 10/28 14:25 「종목만 따로 보낼 수 있게 — 반드시 시황과 같이가 아닌」 → withMkt=false 면 시황 빼고
    if (withMkt === undefined) withMkt = true;
    toast((withMkt ? "시장 한 장 + " : "") + L.length + "장 만드는 중…");
    var lv = document.getElementById("oplive"); if (lv) lv.remove(); lv = document.createElement("div"); lv.id = "oplive"; lv.className = "no-clp"; lv.setAttribute("data-xc", "1"); lv.setAttribute("data-cz", "done");
    lv.style.cssText = "position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 70px);z-index:100009;background:rgba(17,17,17,.92);color:#e8e8e8;border:2px solid #fee500;border-radius:12px;padding:8px 10px;font:12px/1.45 monospace;white-space:pre-wrap;pointer-events:none";
    document.body.appendChild(lv);
    DG = []; dgSid = Math.random().toString(36).slice(2, 8); dg("시작 · 시황 " + (withMkt ? "넣음" : "뺌") + " · " + L.map(function(it){ return it.kind + ":" + (it.id || it.nm || ""); }).join(", ")); dgSend();
    var nm = pbname(), done = false;
    // 11/02 「만드는 중…」에서 멈춘 채 아무것도 안 뜨던 것 — 자료 받기·그림 굽기 어디서든 멈추면 25초 뒤 진단을 띄움
    var wd = setTimeout(function(){ if (!done){ dg("⏰ 45초 넘게 안 끝남"); dgShow("멈춤 — 시간 초과"); } }, 45000);
    var jobs = (withMkt ? [mkMarket] : []).concat(L.map(function(it){ return function(){ return it.kind === "stock" ? mkStock(it.id, it.nm) : it.kind === "myels" ? mkMyEls(it.it) : mkPin(it.pin); }; }));
    // 자료는 같이 받되 한 가지가 멈춰도 15초면 그것만 빼고 감
    new Promise(function(r){ setTimeout(r, 80); }).then(function(){ dg("자료 받는 중…"); return Promise.all(jobs.map(function(fn, j){ return withTO(new Promise(function(r){ setTimeout(r, 30 * j); }).then(fn), 15000).then(function(C){ dg("자료 " + (j + 1) + " " + (C ? (C.refuse ? "거절" : "ok " + (C.title || "")) : "없음(null)")); return C; }, function(e){ dg("자료 " + (j + 1) + " 실패 " + ((e && (e.name + ": " + e.message)) || e)); return null; }); })); }).then(function(Cs){
      var ok = Cs.filter(function(C){ return C && !C.refuse; }), miss = Cs.length - ok.length;
      if (!ok.length){ done = true; clearTimeout(wd); toast("자료를 못 가져왔어요"); dgShow("자료를 못 가져옴"); return; }
      // 그림은 한 장씩: 그리고 → 파일로 → 그림판 비우고 → 다음 (아이폰 그림판 메모리 한도)
      var fs = [];
      dg("자료 끝 · 그림 " + ok.length + "장 시작");
      return ok.reduce(function(p, C, j){ return p.then(function(){ return new Promise(function(r){ setTimeout(r, 60); }); }).then(function(){   // 단계마다 화면에 한 번 숨 쉬게(진행판이 그려지게)
        dg("그림 " + (j + 1) + " 그리는 중… (" + (C.kind || "") + " " + (C.title || "") + ")");
        return new Promise(function(r){ setTimeout(r, 60); });
      }).then(function(){
        var t0 = Date.now(), c; try { c = safeDraw(C, nm); dg("그림 " + (j + 1) + " " + c.width + "x" + c.height + " · " + (Date.now() - t0) + "ms" + (C.img ? " 사진있음" : "") + (tainted(c) ? " ⚠오염" : "")); } catch(e){ dg("그림 " + (j + 1) + " 실패 " + ((e && (e.name + ": " + e.message)) || e)); return; }
        dg("파일 " + (j + 1) + " 바꾸는 중…");
        return blobOf(c).then(function(b){ try { c.width = c.height = 0; } catch(x) {}
          dg("파일 " + (j + 1) + " " + (b ? Math.round(b.size / 1024) + "KB " + b.type : "못 만듦"));
          if (b) fs.push(new File([b], (j + 1) + "_" + (cliLab() ? CLIENT.replace(/[^\w가-힣]+/g, "") + "님_" : "") + (C.title || "한장").replace(/[^\w가-힣]+/g, "_").slice(0, 24) + "_" + kst().toISOString().slice(5, 10).replace("-", "") + (b.type === "image/jpeg" ? ".jpg" : ".png"), {type: b.type || "image/png"})); });
      }); }, Promise.resolve()).then(function(){
        done = true; clearTimeout(wd);
        if (!fs.length){ dgShow("파일을 못 만듦"); toast("만들지 못했어요"); return; }
        dg("준비 창 열기 · " + fs.length + "장 · canShare " + (function(){ try { return navigator.canShare ? navigator.canShare({files: fs}) : "없음"; } catch(e){ return "오류 " + e.name; } })());
        cliDone(); readySheet(fs, "시장 한 장" + (fs.length > 1 ? " 외 " + (fs.length - 1) + "장" : ""));
        if (miss) toast(miss + "개는 자료가 없어 뺐어요");
      });
    }).catch(function(e){ done = true; clearTimeout(wd); console.warn(e); dg("멈춤 " + ((e && (e.name + ": " + e.message)) || e)); toast("만들지 못했어요 (" + ((e && e.name) || "?") + ")"); dgShow("만들기 실패"); });
  }
  function withTO(p, ms){ return new Promise(function(ok, no){ var t = setTimeout(function(){ var e = new Error(ms / 1000 + "초 안에 안 끝남"); e.name = "Timeout"; no(e); }, ms); p.then(function(v){ clearTimeout(t); ok(v); }, function(e){ clearTimeout(t); no(e); }); }); }
  // 그림 → 파일: toBlob 이 아이폰에서 답을 안 주는 경우가 있어 6초 뒤엔 toDataURL 로 직접 바꿈 · 그래도 안 되면 JPEG
  function blobOf(c){
    return new Promise(function(ok){
      var fin = false, end = function(b){ if (!fin){ fin = true; ok(b); } };
      var viaURL = function(type, q){ try { var u = c.toDataURL(type, q), bs = atob(u.split(",")[1]), a = new Uint8Array(bs.length); for (var i = 0; i < bs.length; i++) a[i] = bs.charCodeAt(i); return a.length > 1000 ? new Blob([a], {type: type}) : null; } catch(e){ dg("dataURL 실패 " + e.name); return null; } };
      setTimeout(function(){ if (!fin){ dg("toBlob 응답 없음 → 직접 변환"); end(viaURL("image/png") || viaURL("image/jpeg", 0.9)); } }, 6000);
      try { c.toBlob(function(b){ if (b && b.size > 1000) end(b); else { dg("toBlob 빈 결과 → JPEG"); end(viaURL("image/jpeg", 0.9)); } }, "image/png"); }
      catch(e){ dg("toBlob 오류 " + e.name); end(viaURL("image/jpeg", 0.9)); }
    });
  }
  function tainted(c){ try { c.getContext("2d").getImageData(0, 0, 1, 1); return false; } catch(e){ return true; } }
  function safeDraw(C, nm){ var c = draw(C, nm); if (!tainted(c)) return c; try { c.width = c.height = 0; } catch(x) {} var C2 = {}; for (var k in C){ var v = C[k]; C2[k] = (v && (v instanceof HTMLImageElement || v instanceof HTMLCanvasElement || (v.c && v.c instanceof HTMLCanvasElement))) ? null : v; } return draw(C2, nm); }
  function shareMany(arr){
    return Promise.all(arr.map(function(a, i){ return new Promise(function(res){ a.c.toBlob(function(b){ dg("파일 " + (i + 1) + " " + (b ? Math.round(b.size / 1024) + "KB" : "못 만듦(null)")); try { a.c.width = a.c.height = 0; } catch(x) {} res(b ? new File([b], (i + 1) + "_" + (a.t || "한장").replace(/[^\w가-힣]+/g, "_").slice(0, 24) + "_" + kst().toISOString().slice(5, 10).replace("-", "") + ".png", {type: "image/png"}) : null); }, "image/png"); }); })).then(function(fs){
      fs = fs.filter(Boolean); if (!fs.length) throw new Error("blob");
      dg("준비 창 열기 · " + fs.length + "장 · canShare " + (function(){ try { return navigator.canShare ? navigator.canShare({files: fs}) : "없음"; } catch(e){ return "오류 " + e.name; } })());
      readySheet(fs, "시장 한 장" + (fs.length > 1 ? " 외 " + (fs.length - 1) + "장" : ""));
    });
  }
  /* 🛠 10/28 사용자 「보내기 했더니 카톡이나 문자로 연결 안 돼」 — 아이폰은 「누른 바로 그 순간」에만 공유창을 열어 줌.
     그림을 만드는 동안(자료 받기·그림 굽기) 그 순간이 지나가 공유창이 막혔던 것 → 다 만든 뒤 「카톡·문자로 보내기」 단추를 한 번 더 누르게(그 누름에서 바로 공유창). */
  function esc0(t){ return String(t || "").replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function readySheet(fs, title){
    var lv0 = document.getElementById("oplive"); if (lv0) lv0.remove(); var dg0 = document.getElementById("opdiag"); if (dg0) dg0.remove();   // 늦게라도 다 되면 진단 상자는 치움
    var old = document.getElementById("opready"); if (old) old.remove();
    var box = document.createElement("div"); box.id = "opready"; box.className = "no-clp"; box.setAttribute("data-xc", "1"); box.setAttribute("data-cz", "done");
    var urls = fs.map(function(f){ return URL.createObjectURL(f); });
    // 11/02 사용자 「보내기 한 다음 연결 프로그램이 안 나와」 — 아이폰은 파일과 제목(글)을 같이 넘기면 카톡 등이 목록에서 빠지거나 공유창이 안 뜨는 경우가 있어
    //   파일만 넘김 · canShare 가 거짓이어도 공유 단추는 보여 주고(아이폰 일부에서 잘못 거짓), 실패하면 이유를 같이 알려 줌
    var can = !!navigator.share;
    var img = /^image\//.test(fs[0].type);
    box.innerHTML = '<div class="opr-s"><h3>📨 ' + (img ? (fs.length > 1 ? fs.length + "장이" : "한 장이") : "파일이") + ' 준비됐어요</h3>' +
      '<div class="opr-im">' + urls.map(function(u, i){ return '<div class="opr-c">' + (/^image\//.test(fs[i].type) ? '<img src="' + u + '" alt="">' : '<div class="opr-f">📄 ' + esc0(fs[i].name) + '</div>') +
        (can && fs.length > 1 ? '<button class="opr-one" type="button" data-i="' + i + '">💬 이 장 보내기</button>' : '') + '</div>'; }).join("") + '</div>' +
      (can ? '<button class="opr-go" type="button">💬 카톡·문자로 ' + (fs.length > 1 ? "모두 보내기 (" + fs.length + "장)" : "보내기") + '</button>' : '') +
      (can && fs.length > 1 ? '<p class="opr-n">한꺼번에 안 열리면 그림 아래 「💬 이 장 보내기」로 한 장씩 보내 주세요</p>' : '') +
      '<button class="opr-sv" type="button">' + (img ? (can ? "⬇️ 사진으로 저장" : "⬇️ 그림 저장 (사진에서 보내기)") : "⬇️ 파일 저장") + '</button>' +
      (img ? '<p class="opr-n">그림을 길게 눌러도 저장·공유할 수 있어요</p>' : '') +
      '<button class="opr-x" type="button">닫기</button><button class="opr-dg" type="button" style="display:block;margin:8px auto 0;background:none;border:0;color:var(--sub);font:inherit;font-size:12px;text-decoration:underline">🔧 안 되면 눌러서 진단 보기</button></div>';
    function close(){ box.remove(); setTimeout(function(){ urls.forEach(function(u){ URL.revokeObjectURL(u); }); }, 60000); }
    box.addEventListener("click", function(ev){
      var t = ev.target;
      if (t === box || t.closest(".opr-x")) return close();
      if (t.closest(".opr-dg")) return dgShow("진단 (준비 창)");
      var one = t.closest(".opr-one");
      if (one){   // 11/02 「종목 같이 누르니까 안 돼」 — 아이폰은 여러 장을 한꺼번에 넘기면 공유창이 안 뜨는 경우가 있어 한 장씩도 보낼 수 있게
        var f1 = fs[+one.dataset.i], p1; try { p1 = navigator.share({files: [f1]}); } catch(e){ p1 = Promise.reject(e); }
        dg("한 장 보내기 누름 · " + f1.name + " " + Math.round(f1.size / 1024) + "KB");
        p1.then(function(){ dg("한 장 공유 성공"); one.textContent = "✓ 보냈어요"; one.classList.add("done"); }).catch(function(e){ dg("한 장 공유 실패 " + ((e && (e.name + ": " + e.message)) || e)); if (e && e.name === "AbortError") return; dgShow("한 장 공유 실패"); toast("공유창을 못 열었어요 (" + ((e && e.name) || "?") + ") — 그림을 길게 눌러 저장해 주세요"); });
        return;
      }
      if (t.closest(".opr-go")){
        var p; try { p = navigator.share({files: fs}); } catch(e){ p = Promise.reject(e); }
        dg("모두 보내기 누름 · " + fs.length + "장");
        p.then(function(){ dg("공유 끝(성공)"); close(); }).catch(function(e){ dg("공유 실패 " + ((e && (e.name + ": " + e.message)) || e)); if (e && e.name === "AbortError") return; console.warn(e); dgShow("공유 실패"); try { localStorage.setItem("share_err", (e && (e.name + ": " + e.message)) || "?"); } catch(x) {}
          toast(fs.length > 1 ? "한꺼번에는 안 열려요 (" + ((e && e.name) || "?") + ") — 그림 아래 「💬 이 장 보내기」로 한 장씩 보내 주세요" : "공유창을 못 열었어요 (" + ((e && e.name) || "?") + ") — 「사진으로 저장」 뒤 카톡에서 보내 주세요"); });
        return;
      }
      if (t.closest(".opr-sv")){
        fs.forEach(function(f, i){ setTimeout(function(){ var a = document.createElement("a"); a.href = urls[i]; a.download = f.name; a.target = "_blank"; document.body.appendChild(a); a.click(); a.remove(); }, i * 400); });
        toast("저장했어요 — 사진에서 카톡으로 보내세요");
      }
    });
    document.body.appendChild(box);
  }

  /* ───────────── 🖼 화면별 한 장 만들기 (10/28 15:39) — 화면 키 → {kind:"screen", scene, title, sub, hero, stats, blocks} ───────────── */
  var RAWF = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/";
  function curItem(cat){ var L = (window.M && M.cats && M.cats[cat]) || [], d = window.curDate; if (cur() === cat && d){ var f = L.filter(function(x){ return x.id === d; })[0]; if (f) return f; } return L.length ? L[0] : null; }   // 고른 날짜 그대로
  function moodOf(v){ return v == null ? "flat" : v >= 0.5 ? "up" : v <= -0.5 ? "dn" : "flat"; }
  function cOf(v){ return v == null ? "" : v > 0 ? "up" : v < 0 ? "dn" : ""; }
  function shortNm(n){ var t = String(n || "").replace(/\s+(Common Stock|Ordinary Shares|Common Shares|Class [A-Z]).*$/i, "").replace(/\s+-\s.*$/, ""); for (var i = 0; i < 2; i++) t = t.replace(/,?\s*(Inc\.?|Corporation|Corp\.?|Ltd\.?|Holdings|Co\.?|CO|plc|\(The\))$/i, "").trim(); return t.replace(/\s+-\s*$/, "").trim(); }
  var SNP = null; function sigNames(){ if (!SNP) SNP = gj("archive/x/sig_names.json").then(function(j){ return j || {}; }); return SNP; }
  function nmK(SN, code, name){ return (SN && SN[code]) || shortNm(name) || code; }
  function p100(v){ return v == null ? "–" : Math.round(v * 100) + "%"; }
  // 🌐 시황 리포트
  SCREENS.market = function(){
    var it = curItem("market");
    return Promise.all([it ? gj(file("market", it.id, "data.json")) : null, gj(RAWM + "ledger/ledger.json")]).then(function(r){
      var D = r[0], LG = r[1]; if (!D) return null;
      var stats = (D.kpis || []).filter(function(k){ return num(strip(k.change).split(" ")[0]) != null && /%/.test(strip(k.change).split(" ")[0]); }).slice(0, 4).map(function(k){ var ch = strip(k.change).split(" ")[0], n_ = num(ch); return {l: strip(k.label).replace(/\s*\(.*?\)/, "").split(" / ")[0].slice(0, 10) + " " + strip(k.value), v: ch, c: cOf(n_)}; });
      var mood = moodOf(stats[0] ? num(stats[0].v) : null);
      var chk = (D.checks || []).map(function(c, i){ var t = strip(c), a = t.split(/\.\s/); return {n: a[0].replace(/\.$/, ""), s: a.slice(1).join(". "), v: D.forecasts_p && D.forecasts_p[i] != null ? p100(D.forecasts_p[i]) : null, vc: ACC}; });
      var gr = (D.yesterday_grades || []).map(function(x){ return {n: strip(x.title).replace(/^예고\s*[①-⑩]\s*/, ""), s: strip(x.text), v: x.mark === "✓" ? "✓ 맞음" : x.mark === "✗" || x.cls === "no" ? "✗ 틀림" : "△ 반반", vc: x.cls === "ok" ? "#2f9e44" : x.cls === "no" ? UP : "#d9a441"}; });
      var sch = (D.schedule || []).slice(0, 4).map(function(x){ return {n: strip(x.what), v: strip(x.when), vc: SUB}; });
      var qs = (D.quotes || []).slice(0, 3).map(function(x){ return {n: strip(x.who), s: strip(x.said)}; });
      var al = (LG && LG.allocation || []).filter(function(a){ return a.pct > 0; }).map(function(a){ return {n: a.name.replace(" 코어", ""), pct: a.pct}; });
      var fz = (D.falsify || []).slice(0, 3).map(function(x){ return {n: strip(x.claim), s: strip(x.signal), v: strip(x.dist), vc: SUB}; });
      return {kind: "screen", scene: "city_" + mood, mood: mood, title: "오늘의 시황 리포트", sub: (D.edition_label || "") + " · " + md(D.date) + " · 미국·한국 전날 마감 기준", stats: stats,
        blocks: [["note", {h: "📌 오늘 한 줄", t: strip(D.one_liner), tone: "dark", max: 3}],
          ["list", {title: "🎯 오늘 지켜볼 것 — 그대로 될 확률", items: chk, rank: false}],
          ["list", {title: "✅ 어제 짚은 것, 이렇게 됐어요", items: gr, rank: false}],
          ["alloc", al.length ? al : null, false],
          ["list", {title: "🗣 전문가 한마디", items: qs, rank: false}],
          ["list", {title: "📅 앞으로 볼 일정", items: sch, rank: false}],
          ["list", {title: "🔁 이러면 생각을 바꿔요 (지금과의 거리)", items: fz, rank: false}]],
        note: "시황리포트 " + (D.edition_label || "") + " 내용 · 확률은 리포트가 적은 값"};
    });
  };
  // 🧭 나침반
  SCREENS.sector = function(){
    var it = curItem("sector");
    return Promise.all([it ? gj(file("sector", it.id, "compass.json") + q()) : null, gj("archive/x/regime_mk.json" + q()), gj("archive/x/regime.json" + q()), it ? gj(file("sector", it.id, "top.json")) : null]).then(function(r){
      var C = r[0], RM = r[1], RG = r[2], T = r[3]; if (!C || !C.markets) return null;
      var M_ = C.markets, mk0 = (window.store && store.cpm && M_[store.cpm]) ? store.cpm : "KR", kr = M_[mk0] || M_.KR || {}, kix = (kr.index || [])[0] || {};
      var stats = ["US", "KR", "JP", "CN", "HK"].filter(function(k){ return M_[k] && k !== mk0; }).map(function(k){ var ix = (M_[k].index || [])[0] || {}; return {l: (M_[k].flag || "") + " " + (ix.name || M_[k].name), v: pct(ix.chg1), c: cOf(ix.chg1)}; });
      var order = (RM && RM.order) || ["US", "KR", "JP", "CN", "HK"];
      var reg = RM && RM.markets ? order.filter(function(k){ return RM.markets[k]; }).map(function(k){ var m = RM.markets[k]; return {l: m.flag + " " + m.name, v: m.label || "–", s: (m.cycle > 0 ? "+" : "") + m.cycle + " / " + (m.timing > 0 ? "+" : "") + m.timing, c: /상승/.test(m.label) ? "up" : /하락|위험/.test(m.label) ? "dn" : ""}; }) : null;
      var secs = (kr.sectors || []).slice().sort(function(a, b){ return b.r1 - a.r1; });
      var strong = secs.slice(0, 5).map(function(x){ return {n: (x.icon || "") + " " + x.name, s: (x.big || []).slice(0, 3).map(function(b){ return b.n; }).join(" · "), v: x.r1, bar: x.r1}; });
      var weak = secs.slice(-3).reverse().map(function(x){ return {n: (x.icon || "") + " " + x.name, s: (x.big || []).slice(0, 3).map(function(b){ return b.n; }).join(" · "), v: x.r1, bar: x.r1}; });
      var picks = T && T.top ? T.top.slice(0, 3).map(function(x){ return {n: x.sector, s: (x.picks || []).join(" · "), v: "점수 " + Math.round(x.score * 100), vc: ACC}; }) : [];
      return {kind: "screen", scene: "city_" + moodOf(kix.chg1), mood: moodOf(kix.chg1), title: "시장 나침반", sub: "5개 시장 국면 · " + md(C.date) + " · " + (kr.name || "") + " " + (kix.live ? "장중" : "마감"),
        hero: {l: (kr.flag || "") + " " + (kix.name || "") + " " + (kix.last ? Math.round(kix.last).toLocaleString() : ""), v: pct(kix.chg1), c: cOf(kix.chg1), s: kr.fg ? "시장 온도 " + kr.fg.score + "점 · " + kr.fg.label + " · 국면 " + (kr.regime || "") : ""}, stats: stats,
        blocks: [["note", RG && RG.label ? {h: "🧭 지금 시장은 어느 국면? — " + RG.label, t: strip(RG.verdict), tone: "dark", max: 3} : null],
          ["stat", reg ? {title: "나라별 국면 (아래 숫자 = 경기 점수 / 시장 흐름 점수)", items: reg} : null],
          ["note", kr.summary ? {h: (kr.flag || "") + " 오늘 " + (kr.name || "") + " 장", t: strip(kr.summary), max: 2} : null],
          ["list", {title: "🔥 오늘 강한 업종 (" + (kr.name || "") + ")", items: strong}],
          ["list", picks.length && mk0 === "KR" ? {title: "⭐ 섹터 브리핑 — 오늘 볼 업종·대표주", items: picks, rank: false} : null],
          ["list", {title: weak[0] && weak[0].v > 0 ? "🐢 덜 오른 업종" : "🧊 약한 업종", items: weak, rank: false}]],
        note: "국면 = 경기·시장 흐름 점수로 나눈 구간 · 과거 통계 기준"};
    });
  };
  // 🎲 시장확률 — 실전 성적 경고를 반드시 같이
  SCREENS.prob = function(){
    return Promise.all([window.__probD ? Promise.resolve(window.__probD) : gj("archive/x/prob.json" + q()), gj("archive/x/prob_sec.json" + q())]).then(function(r){
      var D = r[0], PS = r[1]; if (!D || !D.markets) return null;
      var ks = ["KR", "US", "JP", "CN", "HK"].filter(function(k){ return D.markets[k]; }), kr = D.markets.KR || D.markets[ks[0]];
      var t1 = ks.map(function(k){ var m = D.markets[k]; return {l: m.flag + " " + m.name, v: p100(m.p1), s: "평소 " + p100(m.pb1), c: m.p1 >= 0.55 ? "up" : m.p1 <= 0.45 ? "dn" : "", sel: k === "KR"}; });
      var t5 = ks.map(function(k){ var m = D.markets[k]; return {l: m.flag + " " + m.name, v: p100(m.p5), s: "평소 " + p100(m.pb5), c: m.p5 >= 0.55 ? "up" : m.p5 <= 0.45 ? "dn" : ""}; });
      var band = ks.map(function(k){ var m = D.markets[k], b = m.band1 || []; return {n: m.flag + " " + m.name + " " + (m.ixn || ""), s: "다음 거래일 이 범위 안일 가능성 68%", v: b.length ? pct(b[0]) + " ~ " + pct(b[1]) : "–", vc: SUB}; });
      var sc = D.score && D.score.all && D.score.all.d1 || {}, okRec = (sc.n || 0) >= 20 && (sc.hit || 0) >= 55;
      var sec = PS && PS.markets && PS.markets.KR && PS.markets.KR.sectors ? PS.markets.KR.sectors.slice().sort(function(a, b){ return b.p5 - a.p5; }).slice(0, 5).map(function(x){ return {n: (x.icon || "") + " " + x.name, v: p100(x.p5), vc: x.p5 >= 0.55 ? UP : INK}; }) : [];
      return {kind: "screen", scene: "net", title: "시장 확률", sub: "다음 거래일 오를 확률 · 한국시각 " + (D.lvT || D.t || "") + " 기준",
        hero: {l: "🇰🇷 " + (kr.ixn || "코스피") + " 다음 장 오를 확률", v: p100(kr.p1), c: kr.p1 >= 0.55 ? "up" : kr.p1 <= 0.45 ? "dn" : "", s: "평소엔 " + p100(kr.pb1) + " · " + (kr.open_now ? "장중 지금 등락 반영" : "마감 기준")},
        stats: ks.filter(function(k){ return k !== "KR"; }).slice(0, 4).map(function(k){ var m = D.markets[k]; return {l: m.flag + " " + m.name, v: p100(m.p1), c: m.p1 >= 0.55 ? "up" : m.p1 <= 0.45 ? "dn" : ""}; }),
        blocks: [["note", okRec ? {h: "✅ 실전 성적", t: "실전 채점 " + sc.n + "번 중 " + sc.hit + "% 맞음.", tone: "info"} : {h: "⚠️ 참고만 하세요 — 아직 실전 성적이 동전 던지기보다 못해요", t: "실전 채점 " + (sc.n || 0) + "번 중 " + (sc.hit || 0) + "% 맞음. 과거 데이터로는 57~65%였지만 실전에선 아직 못 따라와요 — 이 숫자만 보고 사고팔지 마세요.", tone: "warn", max: 3}],
          ["stat", {title: "다음 거래일 오를 확률", items: t1}],
          ["stat", {title: "다음 5거래일 오를 확률", items: t5}],
          ["list", {title: "📏 다음 거래일 예상 범위", items: band, rank: false}],
          ["list", sec.length ? {title: "🇰🇷 업종별 — 5거래일 뒤 오를 확률 높은 순", items: sec} : null]],
        note: "과거 비슷한 날들의 통계로 계산한 확률 · 미래를 보장하지 않아요"};
    });
  };
  // 💼 포트
  SCREENS.port = function(){
    return Promise.all([mkPort(), gj(RAWM + "market/home.json"), gj(RAWM + "market/port.json")]).then(function(r){
      var C = r[0], H = r[1] || {}, PT = r[2] || {}; if (!C) return null;
      var P = H.port || {}, st_ = PT.stat || {};
      return {kind: "screen", scene: "chart", title: "포트폴리오 — 지금 이렇게 담아요", sub: (P.start ? md(P.start) + "부터 " : "") + (P.asof ? md(P.asof) + " 기준" : "") + " · 지수 ETF 뼈대",
        hero: {l: "💼 기본 포트 " + (P.start ? md(P.start) + "부터" : ""), v: pct(P.base), c: cOf(P.base), s: "같은 기간 S&P500 " + pct(P.spy) + (st_.kospi != null ? " · 코스피 " + pct(st_.kospi) : "")},
        stats: [{l: "⚡ 킥 포트", v: pct(P.kick), c: cOf(P.kick)}, {l: "🇺🇸 S&P500", v: pct(P.spy), c: cOf(P.spy)}, st_.mdd != null ? {l: "가장 크게 빠졌던 폭", v: pct(st_.mdd), c: "dn"} : null, PT.rule && PT.rule.quad ? {l: "지금 국면", v: PT.rule.quad.replace(/^\S+\s/, ""), c: /상승/.test(PT.rule.quad) ? "up" : "dn"} : null].filter(Boolean),
        blocks: [["alloc", C.alloc, true], ["line", C.line], ["rows", C.why, "text"], ["bullets", C.bullets], ["rows", C.sched, "text"]],
        note: C.note};
    });
  };
  // 📊 성적표
  SCREENS.score = function(){
    return Promise.all([gj(RAWM + "market/scores.json"), window.__probD ? Promise.resolve(window.__probD) : gj("archive/x/prob.json" + q())]).then(function(r){
      var S = r[0], PD = r[1]; if (!S || !S.rows) return null;
      var rows = S.rows.filter(function(x){ return x.rate != null; }), rep = rows.filter(function(x){ return x.k === "report"; })[0] || rows[0];
      var d1 = PD && PD.score && PD.score.all && PD.score.all.d1 || {};
      return {kind: "screen", scene: "chart", title: "앱 신호 성적표", sub: "매일 자동 채점 · " + md(String(S.at || "").slice(0, 10)) + " 기준",
        hero: rep ? {l: (rep.ic || "") + " " + rep.t + " 맞음 비율", v: rep.rate + "%", c: rep.rate >= 55 ? "up" : "", s: strip(rep.note)} : null,
        stats: [{l: "🎲 시장확률", v: (d1.hit != null ? d1.hit + "%" : "–"), c: d1.hit >= 55 ? "up" : "dn"}].concat(rows.filter(function(x){ return x !== rep; }).slice(0, 3).map(function(x){ return {l: (x.ic || "") + " " + x.t, v: x.rate + "%", c: x.rate >= 55 ? "up" : x.rate < 45 ? "dn" : ""}; })),
        blocks: [["list", {title: "신호별 맞음 비율", items: rows.slice(0, 8).map(function(x){ return {n: (x.ic || "") + " " + x.t, s: strip(x.note), v: x.rate + "%", vc: x.rate >= 55 ? "#2f9e44" : x.rate < 45 ? UP : INK, bar: x.rate, barc: "rgba(59,91,219,.22)"}; })}],
          ["bullets", (S.good || []).slice(0, 4), "✅ 잘 맞는 것"], ["bullets", (S.bad || []).slice(0, 3), "❌ 덜 맞는 것"]],
        note: "앱이 낸 신호를 정해진 기준으로 매일 채점한 결과"};
    });
  };
  // 🐋 고래
  SCREENS.whale = function(){
    var it = curItem("whale");
    return Promise.all([gj("archive/x/whale_pick.json" + q()), it ? gj(file("whale", it.id, "data.json")) : null]).then(function(r){
      var WP = r[0], D = r[1] || {}; if (!WP || !WP.pick) return null;
      var p = WP.pick, parts = p.parts || {}, MAXP = {"고래": 25, "차트": 25, "수급": 15, "흐름": 20, "뉴스·실적": 15};
      var rank = (WP.rank || []).slice(0, 8).map(function(x){ return {n: x.n + " (" + x.s + ")", v: Math.round(x.tot) + "점", vc: INK, bar: x.tot, barc: "rgba(31,122,108,.28)"}; });
      var hold = (D.hold || []).slice(0, 5).map(function(h){ return {n: h[0], s: h[2] || "", v: h[1] + "곳", vc: INK}; });
      return {kind: "screen", scene: "ship", title: "오늘의 고래 픽", sub: "유명 펀드·투자자가 들고 있는 종목 중 점수 1등 · " + md(WP.whale_date),
        hero: {l: "🐋 " + p.n + " · " + p.s, v: Math.round(p.tot) + "점", s: "지금 $" + (p.last || "") + " · 최근 20일 " + pct(p.r20)},
        stats: Object.keys(parts).slice(0, 4).map(function(k){ return {l: k, v: Math.round(parts[k]) + " / " + (MAXP[k] || 25)}; }),
        blocks: [["bullets", (p.why || []).slice(0, 4), "왜 이 종목인가"], ["list", {title: "🏆 오늘 점수 상위", items: rank}], ["list", hold.length ? {title: "🐳 고래들이 가장 많이 들고 있는 종목", items: hold} : null]],
        note: "고래 보유 공시(13F)는 분기마다·최대 45일 늦게 나와요 · 종목 추천 아님"};
    });
  };
  // ☕ 컵
  SCREENS.cup = function(){
    var it = curItem("cup");
    return Promise.all([it ? gj(file("cup", it.id, "cards.json")) : null, gj("archive/x/cup_live.json" + q()), sigNames()]).then(function(r){
      var D = r[0], LV = r[1], SN = r[2]; if (!D || !D.top) return null;
      var lv = LV && LV.items || {}, all = (D.top || []).concat(D.ath || []);
      var near = all.map(function(c){ var x = lv[c.code], d = x && x.d != null ? x.d : c.dist; return {c: c, d: d, lv: !!x}; }).filter(function(z){ return z.d != null && (Object.keys(lv).length ? z.lv : (z.d > -3 && z.d <= 3)); }).sort(function(a, b){ return Math.abs(a.d) - Math.abs(b.d); });
      var FL = {US: "🇺🇸", KR: "🇰🇷", JP: "🇯🇵", CN: "🇨🇳", HK: "🇭🇰"};
      var row = function(z){ var c = z.c; return {f: FL[c.mkt] || "", n: nmK(SN, c.code, c.name), s: (c.sector || "") + " · 컵 깊이 " + Math.round(c.depth || 0) + "% · " + Math.round(c.weeks || 0) + "주", v: z.d >= 0 ? "넘음 " + pct(z.d) : "남은 " + pct(-z.d).replace("+", ""), vc: z.d >= 0 ? "#2f9e44" : UP}; };
      var ath = (D.ath || []).slice(0, 4).map(function(c){ return {f: FL[c.mkt] || "", n: nmK(SN, c.code, c.name), s: (c.sector || "") + " · 주가강도 " + Math.round(c.rs || 0), v: c.brk ? "돌파" : pct(c.dist), vc: c.brk ? "#2f9e44" : INK}; });
      return {kind: "screen", scene: "chart", title: "컵 차트 — 돌파 임박", sub: "컵 모양으로 쉬었다가 다시 오르려는 종목 · " + md(it.id),
        hero: {l: "🎯 돌파 임박 — 돌파선 ±3% 안", v: near.length + "종목", s: "돌파선 = 컵 손잡이 고점 — 넘으면 새 상승이 시작될 때가 많아요"},
        stats: [{l: "컵 모양 종목", v: D.total || all.length}, {l: "사상 최고가 돌파", v: (D.ath || []).length}, {l: "돌파 완료", v: all.filter(function(c){ return c.brk; }).length}],
        blocks: [["list", {title: "🎯 돌파 임박 — 돌파선까지 남은 거리", items: near.slice(0, 8).map(row)}], ["list", ath.length ? {title: "⭐ 사상 최고가 돌파", items: ath, rank: false} : null]],
        note: "차트 모양 신호 · 실패하는 돌파도 있어요 · 종목 추천 아님"};
    });
  };
  // 📈 갭
  SCREENS.gap = function(){
    var it = curItem("gap");
    return Promise.all([it ? gj(file("gap", it.id, "cards.json")) : null, sigNames()]).then(function(r){
      var D = r[0], SN = r[1]; if (!D || !D.top) return null;
      var FL = {US: "🇺🇸", KR: "🇰🇷", JP: "🇯🇵", CN: "🇨🇳", HK: "🇭🇰"}, top = D.top.slice().sort(function(a, b){ return (b.score || 0) - (a.score || 0); });
      var avg = top.slice(0, 10).reduce(function(s, c){ return s + (c.gap || 0); }, 0) / Math.max(1, Math.min(10, top.length)), held = D.top.filter(function(c){ return c.hold; }).length;
      var bm = D.by_mkt || {}; var mk = Object.keys(bm).map(function(k){ return {l: (FL[k] || "") + " " + k, v: (bm[k].n || bm[k]) + "종목"}; }).slice(0, 2);
      return {kind: "screen", scene: "chart", mood: "up", title: "갭 돌파 종목", sub: "실적·뉴스로 하루에 껑충 뛰고(갭) 그 자리를 지키는 종목 · " + md(it.id),
        hero: {l: "📈 갭 돌파 종목", v: (D.total || D.top.length) + "개", s: "상위 10개 평균 갭 " + pct(avg) + " · 갭 유지 " + held + "/" + D.top.length},
        stats: [{l: "상위 평균 갭", v: pct(avg), c: "up"}, {l: "갭 자리 지킴", v: held + " / " + D.top.length}].concat(mk),
        blocks: [["list", {title: "🏆 갭 점수 상위", items: top.slice(0, 8).map(function(c){ return {f: FL[c.mkt] || "", n: nmK(SN, c.code, c.name), s: (c.sector || "") + " · 갭 " + md(c.gday) + " · 거래량 " + (c.vol ? c.vol.toFixed(1) + "배" : "–") + " · " + (c.hold ? "갭 유지" : "갭 메움"), v: c.gap}; })}]],
        note: "갭 = 전날 가격보다 크게 위에서 시작한 날 · 메워지며 되돌아가는 경우도 있어요 · 종목 추천 아님"};
    });
  };
  // 🔎 거르기
  SCREENS.screen = function(){
    var it = curItem("screen");
    return Promise.all([it ? gj(file("screen", it.id, "screens.json")) : null, sigNames()]).then(function(r){
      var D = r[0], SN = r[1]; if (!D) return null;
      var FL = {US: "🇺🇸", KR: "🇰🇷", JP: "🇯🇵", CN: "🇨🇳", HK: "🇭🇰"};
      var L = function(arr, sfn, vfn){ return (arr || []).slice(0, 5).map(function(x){ return {f: FL[x.m] || "", n: /[가-힣]/.test(x.n) ? x.n : nmK(SN, x.s, x.n), s: sfn(x), v: vfn(x)}; }); };
      var ls = [].concat.apply([], Object.keys(D.lead_sec || {}).map(function(k){ return (D.lead_sec[k] || []).slice(0, 2).map(function(x){ return {f: FL[k] || "", n: x.name, s: x.n + "종목 중", v: "강도 +" + x.rs, vc: UP}; }); })).slice(0, 6);
      return {kind: "screen", scene: "net", title: "아침 거르기 — 눈여겨볼 종목", sub: md(D.date) + " · 미국·한국·일본·중국·홍콩",
        hero: {l: "🔎 오늘 걸린 종목", v: ((D.quiet || []).length + (D.lead || []).length + (D.hush || []).length + (D.triple || []).length) + "개", s: (D.n || 0).toLocaleString() + "종목을 네 가지 거름망으로 거른 결과"},
        stats: [{l: "🤫 조용한 돈 유입", v: (D.quiet || []).length}, {l: "🏆 업종 1등주", v: (D.lead || []).length}, {l: "🌱 조용한 매집", v: (D.hush || []).length}, {l: "🤝 신호 겹침", v: (D.triple || []).length}],
        blocks: [["list", {title: "🤫 조용한 돈 유입 — 가격은 좁게, 거래대금은 크게", items: L(D.quiet, function(x){ return (x.sub || "") + " · 20일 " + pct(x.r20); }, function(x){ return x.tvx ? "거래 " + x.tvx.toFixed(1) + "배" : pct(x.r20); })}],
          ["list", {title: "🏆 업종 1등주 — 20일 수익률", items: L(D.lead, function(x){ return x.sub || ""; }, function(x){ return x.r20; })}],
          ["list", ls.length ? {title: "💪 요즘 강한 업종", items: ls, rank: false} : null]],
        note: "거름망에 걸린 후보 목록 · 종목 추천 아님"};
    });
  };
  // 🗂 더 보기 — 어제 예고 → 오늘 결과 · 두뇌 논지
  SCREENS.sigmore = function(){
    return Promise.all([gj(RAWM + "market/home.json"), gj(RAWM + "brain/state.json")]).then(function(r){
      var H = r[0] || {}, B = r[1] || {}, G = H.grade; if (!G) return null;
      var items = (G.items || []).map(function(x){ return {n: strip(x.t).replace(/^예고\s*[①-⑩]\s*/, ""), s: strip(x.x), v: x.mark === "✓" ? "✓ 맞음" : x.mark === "✗" ? "✗ 틀림" : "△", vc: x.cls === "ok" ? "#2f9e44" : x.cls === "no" ? UP : "#d9a441"}; });
      var nx = (G.next || []).map(function(x){ var a = strip(x.t).split(/\.\s/); return {n: a[0], s: a.slice(1).join(". "), v: x.p != null ? (x.p > 1 ? Math.round(x.p) : Math.round(x.p * 100)) + "%" : "", vc: ACC}; });
      var th = (B.theses || []).slice(0, 3).map(function(x){ var a = strip(x.t).split(" — "); return {n: a[0], s: (a.slice(1).join(" — ") || "") + (x.since ? " · " + md(x.since) + "부터" : ""), v: Math.round((x.conf || 0) * 100) + "%", vc: ACC}; });
      var okN = (G.items || []).filter(function(x){ return x.cls === "ok"; }).length;
      return {kind: "screen", scene: "net", title: "어제 예고 → 오늘 결과", sub: (G.label || "") + " 채점 · " + md(G.date),
        hero: {l: "어제 예고 " + (G.items || []).length + "개 중", v: okN + "개 맞음", c: okN >= (G.items || []).length * 0.6 ? "up" : "", s: G.rate != null ? "누적 적중 " + G.rate + "%" : ""},
        blocks: [["list", {title: "✅ 어제 예고, 이렇게 됐어요", items: items, rank: false}], ["list", nx.length ? {title: "🎯 오늘의 예고 — 내일 아침 채점", items: nx, rank: false, wrap2: true} : null],
          ["note", B.summary ? {h: "🧠 지금 시장 생각", t: strip(B.summary), tone: "dark", max: 5} : null], ["list", th.length ? {title: "🧠 지금 가장 무게 두는 생각 (확신 순)", items: th, wrap2: true} : null]],
        note: "매일 숫자로 채점하는 예고 · 확률은 앱이 적은 값"};
    });
  };
  // 🏦 채권 · 📦 펀드 · 🎯 ELS (사모 라인업은 절대 안 넣음)
  function prodData(){ return gj("archive/x/products.json" + q()); }
  SCREENS.bond = function(sk){
    return Promise.all([prodData(), gj("archive/x/brl_live.json" + q())]).then(function(r){
      var P = r[0], BL = r[1]; if (!P || !P.krw) return null;
      var kr = P.krw.slice().filter(function(x){ return sk === "oth" ? !/국채|국고/.test(x.kind + x.name) : sk === "gov" || !sk ? /국채|국고|국민주택/.test(x.kind + x.name) || !sk : true; }).sort(function(a, b){ return (b.after || 0) - (a.after || 0); }), best = kr[0] || {};
      var ust = P.ust || {}, ui = (ust.items || []).slice().sort(function(a, b){ return (b.ytm || 0) - (a.ytm || 0); });
      var bfx = P.brl && P.brl.fx, brl = bfx && bfx.length ? bfx[bfx.length - 1][1] : null;
      return {kind: "screen", scene: "bank", title: "채권 — 지금 받을 수 있는 이자", sub: "미래에셋증권 판매 채권 · " + md(P.updated ? String(P.updated).slice(0, 10) : today()),
        hero: sk === "ust" && ui[0] ? {l: "🇺🇸 판매 미국채 최고 수익률", v: (+ui[0].ytm).toFixed(2) + "%", c: "up", s: ui[0].name + " · 만기 " + (ui[0].mat || "")} : {l: sk === "oth" ? "🏢 공사채·회사채 세후 수익률 최고" : "🇰🇷 국고채 세후 수익률 최고", v: (best.after || 0).toFixed(2) + "%", c: "up", s: shortNm(best.name) + " · 은행 예금으로 치면 " + (best.bank || "–") + "%"},
        stats: [ust.y10 ? {l: "🇺🇸 미국채 10년 금리", v: (+ust.y10).toFixed(2) + "%"} : null, ui[0] ? {l: "🇺🇸 판매 미국채 최고", v: (+ui[0].ytm).toFixed(2) + "%", c: "up"} : null, ust.fx ? {l: "원/달러", v: Math.round(ust.fx).toLocaleString() + "원"} : null, brl ? {l: "🇧🇷 헤알/원", v: (+brl).toFixed(1) + "원"} : null].filter(Boolean),
        blocks: [sk === "ust" ? null : ["list", {title: sk === "oth" ? "🏢 공사채·회사채 — 세후 수익률 높은 순" : sk === "gov" ? "🇰🇷 국고채 — 세후 수익률 높은 순" : "🇰🇷 국고채·공사채 — 세후 수익률 높은 순", items: kr.slice(0, sk ? 8 : 6).map(function(x){ return {n: x.name, s: (x.kind || "") + " · 만기 " + (x.mat || "") + (x.bank ? " · 예금 환산 " + x.bank + "%" : ""), v: (x.after || 0).toFixed(2) + "%", vc: UP}; })}],
          ["list", ui.length && sk !== "gov" && sk !== "oth" ? {title: "🇺🇸 미국채 — 만기까지 받는 수익률", items: ui.slice(0, sk === "ust" ? 8 : 4).map(function(x){ return {n: x.name, s: "만기 " + (x.mat || "") + (x.cpn != null ? " · 쿠폰 " + x.cpn + "%" : ""), v: (+x.ytm).toFixed(2) + "%", vc: UP}; })} : null],
          ["bullets", ["만기까지 들고 있으면 세후 수익률이 거의 그대로 확정돼요", "중간에 팔면 그때 금리에 따라 손익이 달라져요 · 해외 채권은 환율도 같이 움직여요"], "알아 두기"]],
        note: "미래에셋증권 공개 숫자 그대로 · 세후 = 이자소득세 15.4% 뺀 값"};
    });
  };
  SCREENS.fund = function(sk){
    return prodData().then(function(P){
      if (!P || !P.funds) return null;
      var F = P.funds.filter(function(f){ return (f.aum || 0) >= 10 && f.y1 != null && !f.pv; }), top = F.slice().sort(function(a, b){ return b.y1 - a.y1; });
      var bt = {}; F.forEach(function(f){ var k = f.t || "기타"; if (!bt[k] || f.y1 > bt[k].y1) bt[k] = f; });
      var types = Object.keys(bt).map(function(k){ return bt[k]; }).sort(function(a, b){ return b.y1 - a.y1; }).slice(0, 5);
      return {kind: "screen", scene: "bank", mood: "up", title: "공모펀드 수익률 TOP", sub: "미래에셋증권 펀드 검색 · 순자산 10억 이상 · 1년 수익률 순",
        hero: {l: "📦 비교한 공모펀드", v: F.length.toLocaleString() + "개", s: "1위 " + shortNm(top[0] && top[0].n).slice(0, 22) + " " + pct(top[0] && top[0].y1)},
        blocks: (function(){ var a = ["list", {wrap2: true, title: "🏆 1년 수익률 TOP 8", items: top.slice(0, 8).map(function(f){ return {n: f.n, s: (f.co || "") + " · " + (f.st || f.t || "") + " · 3개월 " + pct(f.m3), v: f.y1}; })}], b = ["list", {wrap2: true, title: "🗂 유형별 1등", items: types.map(function(f){ return {n: f.t + " — " + f.n, s: (f.co || ""), v: f.y1}; }), rank: false}]; return sk === "type" ? [b, a] : [a, b]; })(),
        note: "공모펀드만 · 수수료·보수는 상품마다 달라요"};
    });
  };
  SCREENS.els = function(sk){
    return prodData().then(function(P){
      if (!P || !P.els) return null;
      if (sk === "done" && P.els_done && P.els_done.length){ var DN_ = P.els_done.slice(0, 8);
        return {kind: "screen", scene: "chart", title: "ELS · ELB 최근 청약 완료", sub: "미래에셋증권 · " + md(today()) + " 기준", hero: {l: "최근 청약 완료", v: P.els_done.length + "개", s: "연 수익률 · 기초자산"},
          blocks: [["list", {wrap2: true, title: "최근 청약 완료", rank: false, items: DN_.map(function(x){ return {n: x.n, s: (x.ua || "") + (x.e ? " · 마감 " + md(x.e) : ""), v: x.cpn != null ? x.cpn + "%" : null, vc: UP}; })}]], note: "미래에셋증권 공개 숫자 그대로"}; }
      var td = today(), E = P.els.filter(function(x){ return !x.e || x.e >= td; }), els = E.filter(function(x){ return x.t !== "ELB"; }), elb = E.filter(function(x){ return x.t === "ELB"; });
      var top = E.slice().sort(function(a, b){ return (b.cpn || 0) - (a.cpn || 0); }), soon = E.map(function(x){ return x.e; }).filter(Boolean).sort()[0];
      var uc = {}; E.forEach(function(x){ String(x.ua || "").split(/,\s*/).forEach(function(u){ if (u) uc[u] = (uc[u] || 0) + 1; }); });
      var ua = Object.keys(uc).sort(function(a, b){ return uc[b] - uc[a]; }).slice(0, 3);
      return {kind: "screen", scene: "chart", title: "ELS · ELB 청약 중", sub: "미래에셋증권 · " + md(td) + " 기준",
        hero: {l: "🎯 지금 청약 중", v: E.length + "개", s: "ELS " + els.length + " · ELB(원금지급) " + elb.length + (soon ? " · 가장 빠른 마감 " + md(soon) : "")},
        stats: [top[0] ? {l: "최고 연 수익률", v: top[0].cpn + "%", c: "up"} : null, soon ? {l: "가장 빠른 마감", v: md(soon)} : null, ua.length ? {l: "많이 쓰는 기초자산", v: ua[0]} : null].filter(Boolean),
        blocks: [["list", {title: "💰 연 수익률(조건 충족 시) 높은 순", items: top.slice(0, 8).map(function(x){ return {n: x.n, s: (x.ua || "") + " · " + String(x.desc || "").split(",")[0] + (x.e ? " · 마감 " + md(x.e) : ""), v: x.cpn + "%", vc: x.t === "ELB" ? "#2f9e44" : UP}; })}],
          ["note", {h: "알아 두기", t: "ELS는 조건이 맞으면 약속한 이자를 주지만, 기초자산이 크게 떨어지면(낙인) 원금 손실이 날 수 있어요. ELB는 원금을 지급하는 대신 이자가 낮아요.", max: 3}]],
        note: "미래에셋증권 공개 숫자 그대로 · 연 수익률은 조건 충족 시 · 원금 손실 가능(ELS)"};
    });
  };
  // 📰 피드
  SCREENS.feed = function(){
    return Promise.all([gj(RAWM + "feeds/my_feed.json"), gj(RAWM + "feeds/hot.json"), gj(RAWM + "brain/state.json")]).then(function(r){
      var F = r[0], HT = r[1] || {}, B = r[2] || {}; if (!F || !F.items) return null;
      var hot = HT.items || {}, td = today();
      var it = F.items.filter(function(x){ return String(x.at || "").slice(0, 10) === td; });
      var imp = it.filter(function(x){ return hot[x.id]; }).sort(function(a, b){ return (hot[b.id].lv || 0) - (hot[a.id].lv || 0); }).slice(0, 5);
      var rest = it.filter(function(x){ return !hot[x.id] && x.title; }).slice(0, 8 - imp.length);
      var row = function(x){ var h = hot[x.id]; return {n: (h ? (h.lv >= 2 ? "🔴 " : "🟡 ") : "") + strip(x.title), s: (x.press || x.name || x.src || "") + " · " + String(x.at || "").slice(11, 16), v: null}; };
      return {kind: "screen", scene: "net", title: "오늘의 주요 뉴스", sub: md(td) + " · " + String(F.at || "").slice(11, 16) + "까지 · 오늘 " + it.length + "건 중 골라",
        blocks: [["note", B.summary ? {h: "🧠 지금 시장, 한 문단으로", t: strip(B.summary), tone: "dark", max: 6} : null],
          ["list", imp.length ? {title: "🔴🟡 꼭 볼 뉴스", items: imp.map(row), rank: false, wrap2: true} : null],
          ["list", {title: "📰 방금 들어온 뉴스", items: rest.map(row), rank: false, wrap2: true}]],
        note: "여러 언론·블로그·텔레그램을 모은 것 · 원문 확인 권장"};
    });
  };
  /* ───────────── 📄 지금 보고 있는 부분 → 한 장 (10/28 15:58 「하위 카테고리까지 · 어느 화면에서든 그 화면의 대부분을 차지하는 내용」) ─────────────
     화면 글자를 그대로 캡처하지 않고, 카드마다 제목·표·「이름 — 숫자」 짝·설명 글을 뽑아 같은 디자인으로 다시 그림. */
  var VAL = /^[+−\-–]?[\d,]+(\.\d+)?\s*(%p?|원|개|배|점|주|곳|종목|억|조|만|달러|일|건|번|위|bp)?(\s*[\/·~]\s*[+−\-]?[\d,]+(\.\d+)?\s*(%|원|개|점)?)?$/;
  var JUNK = /^(펼치기|접기|자세히|자세히 ▾|더 보기|전체 보기|보기|닫기|열기|뒤로|원문|공유|📤 공유|▾|▴|›|‹|→|←|.*(펼치기|접기)\s*[▾▴]?|.*보기\s*[▾›]|누르면 .*|.*\d+개 더 보기.*)$/;
  function vis(el){ return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length)); }
  function cl(t){ return String(t || "").replace(/\s+/g, " ").trim(); }
  function cardTitle(c){
    var h = c.querySelector("h1,h2,h3,h4,summary,.ct,.sh-top b,.pd-h b,b,strong"); var t = h && vis(h) ? cl(h.innerText.split("\n")[0]) : "";
    return t.length > 46 ? t.slice(0, 45) + "…" : t;
  }
  function cardBlocks(c, fallbackTitle){
    var title = cardTitle(c) || fallbackTitle || "", out = [];
    var btn = {}; [].forEach.call(c.querySelectorAll("button,a.btn,.seg2,.chip-row,select,input"), function(b){ cl(b.innerText).split(/\s{2,}|\n/).forEach(function(t){ if (t) btn[cl(t)] = 1; }); btn[cl(b.innerText)] = 1; });
    // 표
    var rows = [].filter.call(c.querySelectorAll("tr"), vis).map(function(tr){ return [].map.call(tr.children, function(td){ return cl(td.innerText); }).filter(Boolean); }).filter(function(r){ return r.length; });
    if (rows.length >= 2){
      var hd = rows[0].length > 1 && rows.slice(1).every(function(r){ return r.length === rows[0].length; }) && !rows[0].some(function(x){ return /\d/.test(x); }) ? rows.shift() : null;
      out.push(["list", {title: title + (hd ? "  (" + hd.slice(1).join(" · ") + ")" : ""), rank: false, wrap2: true, max: 10, items: rows.slice(0, 10).map(function(r){ return {n: r[0], s: r.length > 2 ? r.slice(1, -1).join(" · ") : "", v: r.length > 1 ? r[r.length - 1] : null, vc: /^[+]/.test(r[r.length - 1]) ? UP : /^[−\-]/.test(r[r.length - 1]) ? DN : INK}; })}]);
      return out;
    }
    var lines = c.innerText.split("\n").map(cl).filter(function(l){ return l && l !== title && !btn[l] && !JUNK.test(l) && l.length > 1; });
    var seen = {}; lines = lines.filter(function(l){ if (seen[l]) return false; seen[l] = 1; return true; });
    var items = [], para = [], i = 0;
    while (i < lines.length && items.length < 10){
      var a = lines[i], b = lines[i + 1];
      if (b && VAL.test(b) && !VAL.test(a) && a.length <= 30){ items.push({n: a, v: b, vc: /^[+]/.test(b) ? UP : /^[−\-–]/.test(b) ? DN : INK}); i += 2; continue; }
      var m = /^(.{2,40}?)\s+([+−\-]?[\d,]+(\.\d+)?\s*(%p?|원|개|배|점|곳|종목))$/.exec(a);
      if (m){ items.push({n: m[1], v: m[2], vc: /^[+]/.test(m[2]) ? UP : /^[−\-]/.test(m[2]) ? DN : INK}); i++; continue; }
      if (VAL.test(a) && items.length && items[items.length - 1].v == null){ items[items.length - 1].v = a; i++; continue; }
      if (a.length > 44) para.push(a); else items.push({n: a, v: null});
      i++;
    }
    // 설명만 있는 짧은 줄은 앞 항목의 작은 글로
    var merged = []; items.forEach(function(it){ var last = merged[merged.length - 1]; if (it.v == null && last && last.v != null && !last.s && it.n.length > 12) last.s = it.n; else merged.push(it); });
    if (merged.length) out.push(["list", {title: title, rank: false, wrap2: true, max: 10, items: merged.slice(0, 10)}]);
    if (para.length) out.push(["note", {h: merged.length ? "" : title, t: para.slice(0, 3).join(" "), max: 6}]);
    return out;
  }
  function outerCards(root){
    var C = [].filter.call(root.querySelectorAll("section.card, .card, details, .pd-tap, .hm-card, .tile, .kpi-row"), vis);
    return C.filter(function(c){ for (var p = c.parentElement; p && p !== root; p = p.parentElement){ if (C.indexOf(p) >= 0) return false; } return true; });
  }
  function layoutBlocks(root){   // 카드 클래스가 없는 화면도 — 화면 폭을 거의 다 쓰는 덩어리로 나눔
    var vh = window.innerHeight, rw = root.getBoundingClientRect().width || 360, out = [];
    (function walk(el, d){
      [].forEach.call(el.children, function(c){
        if (!vis(c) || /^(SCRIPT|STYLE|BUTTON|NAV|IMG|SVG|svg|INPUT|SELECT)$/.test(c.tagName) || c.id === "opbtn" || c.id === "bnav") return;
        var r = c.getBoundingClientRect(); if (r.height < 40 || r.width < rw * 0.6) return;
        if ((r.height > vh * 1.1 || c.classList.contains("hero") === false && c.children.length > 0 && r.height > vh * 0.9) && d < 6 && c.children.length) walk(c, d + 1);
        else out.push(c);
      });
    })(root, 0);
    return out.filter(function(c){ return !c.classList.contains("hero") && !c.classList.contains("dates") && !c.classList.contains("seg2") && !/^(tabs|bnav)$/.test(c.id); });
  }
  function inView(root){   // 화면에 보이는 덩어리 (가장 크게 보이는 것 위주, 최대 5개)
    var top = 64, bot = window.innerHeight - 70;
    var score = function(list){ return list.map(function(c){ var r = c.getBoundingClientRect(); return {c: c, v: Math.max(0, Math.min(r.bottom, bot) - Math.max(r.top, top))}; }).filter(function(x){ return x.v > 60; }); };
    var cs = score(outerCards(root)); if (!cs.length) cs = score(layoutBlocks(root));
    if (!cs.length) return [];
    var big = cs.reduce(function(a, b){ return b.v > a.v ? b : a; }), i0 = cs.indexOf(big);
    if (big.v > (bot - top) * 0.55) return cs.slice(Math.max(0, i0 - 1), i0 + 3).filter(function(x){ return x.v > 100 || x === big; }).map(function(x){ return x.c; });   // 큰 카드 하나가 화면 대부분
    return cs.slice(0, 10).map(function(x){ return x.c; });   // 작은 줄들이 여럿 — 보이는 것 다
  }
  function grpScene(k){ var g = TABS[k]; return g === "상품" ? "bank" : g === "신호" ? "chart" : g === "피드" ? "net" : g === "포트" ? "chart" : g === "종목" ? "chart" : "city_flat"; }
  function heroName(){ var h = document.querySelector("#main .hero h1"); return h ? cl(h.innerText) : ""; }
  function domScreen(opt){
    opt = opt || {};
    var sh = document.getElementById("sheet"), root, cards, title, sub;
    if (sh){ root = sh.querySelector(".sh-body") || sh; title = cl((sh.querySelector(".sh-top b") || {}).innerText || "") || heroName(); cards = outerCards(root); if (!cards.length) cards = [root]; }
    else { root = document.getElementById("main") || document.body; cards = inView(root); title = heroName(); }
    var pvOn = cur() === "fund" && document.querySelector("#pdseg .on[data-k=pv]");
    if (pvOn || /사모|🔒/.test(title)) return Promise.resolve({refuse: "사내 사모 라인업은 고객용 한 장에 넣지 않아요"});
    var n0 = cards.length; cards = cards.filter(function(c){ return !/사모|🔒/.test(c.innerText); });   // 🔒 사모 칸은 통째로 뺌
    if (n0 && !cards.length) return Promise.resolve({refuse: "사내 사모 라인업은 고객용 한 장에 넣지 않아요"});
    if (!cards.length) return Promise.resolve(null);
    var seg = document.querySelector("#main .seg2 .on, #main .dates .date.on"), segT = seg ? cl(seg.innerText) : "";
    var first0 = cards.length === 1 || cards[0].getBoundingClientRect().height > 300 ? cardTitle(cards[0]) : "";
    var head = {kind: "screen", scene: grpScene(cur()), title: sh ? title : (title.replace(/^\S+\s/, "") || "지금 화면") + (first0 && !sh ? " — " + first0.replace(/^[^\w가-힣]+/, "") : ""), sub: (sh ? md(today()) : /^\d{1,2}\/\d{1,2}/.test(segT) ? segT.replace(/^(\d{1,2}\/\d{1,2})(\S)/, "$1 ($2)") : (segT ? segT + " · " : "") + md(today())) + " · 앱 화면 그대로", note: "앱 화면을 그대로 옮겼어요"};
    if (!opt.text && window.loadScript && window.H2P){   // 📸 카드를 그림 그대로 (차트 포함)
      return loadScript(document, window.H2P).then(function(){ return window.snapEls ? snapEls(cards.slice(0, 6)) : Promise.reject("no snap"); }).then(function(cvs){
        if (!cvs || !cvs.length) throw new Error("빈 그림");
        head.blocks = cvs.map(function(c){ return ["img", {c: c, max: cvs.length === 1 ? 2600 : 1500}]; }); return head;
      }).catch(function(e){ console.warn("snap 실패 → 글로", e); return domScreen({text: true}); });
    }
    var blocks = [], small = [], flush = function(){ if (small.length){ blocks.push(["list", {title: blocks.length ? "" : "화면에 보이는 항목", rank: false, wrap2: true, max: 10, items: small.slice(0, 10)}]); small = []; } };
    cards.forEach(function(c){
      var r = c.getBoundingClientRect();
      if (r.height < 150 && !c.querySelector("tr")){   // 접힌 줄·작은 칸 → 한 줄 항목으로 모음
        var ls_ = c.innerText.split("\n").map(cl).filter(function(l){ return l && !JUNK.test(l) && l !== "▶" && l.length > 1; });
        if (!ls_.length) return;
        var it = {n: ls_[0], s: ls_.slice(1).filter(function(l){ return !VAL.test(l); }).join(" · ").slice(0, 90), v: ls_.slice(1).filter(function(l){ return VAL.test(l); })[0] || null};
        if (it.v) it.vc = /^[+]/.test(it.v) ? UP : /^[−\-–]/.test(it.v) ? DN : INK;
        small.push(it); return;
      }
      flush(); blocks = blocks.concat(cardBlocks(c, title));
    });
    flush();
    blocks = blocks.filter(function(b){ return b && b[1]; }).slice(0, 10);
    if (!blocks.length) return Promise.resolve(null);
    var first = cards.length === 1 || cards[0].getBoundingClientRect().height > 300 ? cardTitle(cards[0]) : "";
    return Promise.resolve({kind: "screen", scene: grpScene(cur()), title: sh ? title : (title.replace(/^\S+\s/, "") || "지금 화면") + (first && !sh ? " — " + first.replace(/^[^\w가-힣]+/, "") : ""), sub: (segT ? segT + " · " : "") + md(today()) + " · 앱 화면 내용 정리", blocks: blocks, note: "앱 화면의 내용을 그대로 옮겨 정리했어요"});
  }
  function screenSummary(){   // 화면 요약 한 장 (하위 탭·날짜 반영) — 없으면 null
    var k = cur(), seg = document.querySelector("#pdseg .on"), sk = seg ? seg.dataset.k : null;
    if (k === "fund" && sk === "pv") return null;
    if (k === "bond" && (sk === "brl" || sk === "bru")) return null;
    if (k === "els" && (sk === "design" || sk === "cmp")) return null;
    return SCREENS[k] ? function(){ return SCREENS[k](sk); } : null;
  }
  function sendChooser(){   // 🏠 밖의 화면: 요약 한 장 / 지금 보는 부분 / (펼친 상품)
    var old = document.getElementById("opch"); if (old) old.remove();
    var k = cur(), R = TABS[k] === "상품" ? selected() : null, sum = screenSummary(), sh = document.getElementById("sheet");
    var vc = sh ? [] : inView(document.getElementById("main") || document.body), vt = sh ? cl((sh.querySelector(".sh-top b") || {}).innerText || "") : vc.map(cardTitle).filter(Boolean).slice(0, 3).join(" · ");
    var opts = [];
    if (R) opts.push(["prod", "📦 펼친 이 상품 한 장", cl(R.o && (R.o.n || R.o.name) || "")]);
    if (sum && !sh) opts.push(["sum", "🗂 이 화면 요약 한 장", heroName() + (document.querySelector("#pdseg .on") ? " · " + cl(document.querySelector("#pdseg .on").innerText) : "")]);
    opts.push(["view", sh ? "📄 열어 둔 이 내용 한 장" : "📄 지금 보고 있는 부분 한 장", vt || "화면에 보이는 카드"]);
    var box = document.createElement("div"); box.id = "opch";
    box.innerHTML = '<div class="opc-s"><h3>📨 보내기</h3><label class="opc-n">✍️ 보내는 사람 <input id="opcnm" maxlength="30" placeholder="내 이름 (예: 김OO PB · 비워도 돼요)" value="' + String(ls("pbname") || "").replace(/[&<>"]/g, "") + '"></label>' + cliHTML() +
      opts.map(function(o, i){ return '<button class="opc-b' + (i === 0 ? " main" : "") + '" data-o="' + o[0] + '">' + o[1] + ' <small>' + String(o[2]).replace(/[&<>"]/g, "").slice(0, 80) + '</small></button>'; }).join("") +
      '<button class="opc-x" data-x="1">닫기</button></div>';
    document.body.appendChild(box); cliBind(box);
    var nmI = document.getElementById("opcnm"); if (nmI) nmI.addEventListener("input", function(){ ls("pbname", nmI.value.trim().slice(0, 30)); });
    box.addEventListener("click", function(ev){ var t = ev.target; if (t === box || t.closest("[data-x]")){ box.remove(); return; } var o = t.closest("[data-o]"); if (!o) return; box.remove(); go2(o.dataset.o, R, sum); });
  }
  function go2(o, R, sum){
    var p = o === "prod" ? mkProduct(R) : o === "sum" ? sum() : domScreen();
    toast("한 장 만드는 중…");
    p.then(function(C){ if (!C){ toast("이 화면은 한 장으로 옮길 내용이 없어요"); return; } if (C.refuse){ toast(C.refuse); return; } var cv = draw(C, pbname()), sp = share(cv, C.title); cliDone(); return sp; }).catch(function(e){ console.warn(e); toast("만들지 못했어요"); });
  }
  /* ───────────── 공유 ───────────── */
  function share(c, title){
    var pre = cliLab() ? CLIENT.replace(/[^\w가-힣]+/g, "") + "님_" : "";
    return blobOf(c).then(function(b){
      if (!b) throw new Error("blob");
      var f = new File([b], pre + (title || "한장").replace(/[^\w가-힣]+/g, "_").slice(0, 30) + "_" + kst().toISOString().slice(5, 10).replace("-", "") + (b.type === "image/jpeg" ? ".jpg" : ".png"), {type: b.type || "image/png"});
      readySheet([f], title || "한 장");
    });
  }
  // 💌 바로 만들던 곳(종목 화면 📨 · 상품 줄 「이 상품 한 장 보내기」 · 종목 한 장)도 이름 칸을 한 번 거치게
  function ask(title, run){
    var old = document.getElementById("opch"); if (old) old.remove();
    var box = document.createElement("div"); box.id = "opch";
    box.innerHTML = '<div class="opc-s"><h3>📨 ' + String(title || "보내기").replace(/[&<>"]/g, "") + '</h3><label class="opc-n">✍️ 보내는 사람 <input id="opcnm" maxlength="30" placeholder="내 이름 (예: 김OO PB · 비워도 돼요)" value="' + String(ls("pbname") || "").replace(/[&<>"]/g, "") + '"></label>' + cliHTML() +
      '<button class="opc-go" data-go="1">한 장 만들기</button><button class="opc-x" data-x="1">닫기</button></div>';
    document.body.appendChild(box); cliBind(box);
    var nmI = document.getElementById("opcnm"); if (nmI) nmI.addEventListener("input", function(){ ls("pbname", nmI.value.trim().slice(0, 30)); });
    box.addEventListener("click", function(ev){ var t = ev.target; if (t === box || t.closest("[data-x]")){ box.remove(); return; } if (t.closest("[data-go]")){ box.remove(); run(); } });
  }
  /* 🇰🇷 11/19 오늘 국장 한 장 — 첫 화면 「🇰🇷 오늘 국장」 칸의 📨 (사용자 「시황 한 장의 일부라도 고객에게」)
     live_kr(10분마다) · wl_live(크게 움직인 대형주 뉴스 제목) · flow_kr(수급) · bear(큰 흐름) — 화면 칸과 같은 숫자 · 사라·팔라는 말 없음 */
  SCREENS.krday = function(){
    var q5 = "?" + Math.floor(Date.now() / 120000);
    return Promise.all([gj("archive/x/live_kr.json" + q5), gj("archive/x/wl_live.json" + q5), window.__flowLine ? window.__flowLine().catch(function(){ return ""; }) : "", gj(RAWM + "market/bear.json" + q())]).then(function(r){
      var K = r[0], WL = r[1], FL = r[2], BR = r[3]; if (!K || !K.index) return null;
      var IX = {}; K.index.forEach(function(x){ IX[x.name] = x; }); var kp = IX["코스피"], kq = IX["코스닥"]; if (!kp) return null;
      var td = today(), isT = K.date === td, closed = !isT || String(K.t || "") >= "15:30";
      var when = isT ? (closed ? md(K.date) + " " + K.t + " 마감" : md(K.date) + " 장중 " + K.t + " 기준") : md(K.date) + " 마감";
      var up = K.up || 0, dn = K.down || 0, tot = up + dn + (K.flat || 0), mood = moodOf(kp.chg);
      var big = function(L){ return (L || []).filter(function(x){ return (x.n || 0) >= 8; }); };
      var lead = function(L){ return (L || []).slice().sort(function(a, b){ return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 3).map(function(x){ return x.n + " " + pct(x.r); }).join(" · "); };
      var strong = big(K.strong).slice(0, 4).map(function(x){ return {n: x.name, s: lead(x.lead), v: x.r, bar: x.r}; });
      var weak = big(K.weak).slice(0, 3).map(function(x){ return {n: x.name, s: lead(x.lead), v: x.r, bar: x.r}; });
      var stars = (K.value || []).slice(0, 5).map(function(x){ return {n: x.n, r: x.r, p: x.p, v: x.v}; });
      var why = ((WL && WL.why) || []).filter(function(w){ return w.day === K.date; }).sort(function(a, b){ return Math.abs(b.r) - Math.abs(a.r); }).slice(0, 4)
        .map(function(w){ var nw = (w.news || [])[0]; return {n: w.n, s: nw ? nw.t : "관련 뉴스 없음 — 업종·수급 영향일 수 있어요", v: w.r}; });
      var SN = isT ? (K.snaps || []) : [], line = SN.length >= 3 ? {a: SN.map(function(x){ return x[3]; }), b: SN.map(function(x){ return x[4]; }), la: "코스피", lb: "코스닥", from: SN[0][0]} : null;
      var bk = ((BR && BR.markets) || []).filter(function(m){ return m.key === "kospi"; })[0];
      var bigp = bk && bk.dd != null ? {h: "📏 큰 흐름", t: "코스피는 고점보다 " + pct(bk.dd) + (bk.state === "🐻" ? " — 하락장 구간(종가 기준)이에요. 하루 반등보다 큰 흐름이 돌아서는지가 중요해요." : bk.state === "🟡" ? " — 조정 구간(종가 기준)이에요." : " — 큰 흐름은 정상 구간이에요."), tone: bk.state === "🐻" ? "warn" : "info", max: 3} : null;
      return {kind: "screen", scene: "city_" + mood, mood: mood, title: "오늘의 한국 증시", sub: when + " · 코스피·코스닥",
        hero: {l: "🇰🇷 코스피 " + Math.round(kp.last).toLocaleString(), v: pct(kp.chg, 2), c: cOf(kp.chg), s: tot > 100 ? "오른 종목 " + up.toLocaleString() + " · 내린 종목 " + dn.toLocaleString() + " (" + Math.round(up / tot * 100) + "%가 올랐어요)" : ""},
        stats: [kq ? {l: "코스닥 " + (Math.round(kq.last * 10) / 10).toLocaleString(), v: pct(kq.chg, 2), c: cOf(kq.chg)} : null, K.limit_up != null ? {l: "상한가", v: K.limit_up + "개", c: ""} : null].filter(Boolean),
        blocks: [["line", line],
          ["note", FL ? {h: "🧲 누가 샀나", t: FL.replace(/^코스피 /, "코스피 · "), max: 2} : null],
          ["list", strong.length ? {title: "🔥 오늘 강한 업종 · 대표 종목", items: strong, rank: false} : null],
          ["list", weak.length ? {title: "🧊 오늘 약한 업종", items: weak, rank: false} : null],
          ["stars", stars.length >= 3 ? stars : null],
          ["list", why.length ? {title: "⚡ 크게 움직인 대형주 — 뉴스 제목", items: why, rank: false} : null],
          ["note", bigp]],
        note: "한국거래소 시세(10분마다) · 뉴스 제목은 네이버 증권 · 제목이 이유를 다 말해 주진 않아요"};
    });
  };
  /* 🗣 11/24 냉정 분석 7차 ⑫ 「보는 화면 = 보내는 한 장」 — 첫 화면(say.js)과 같은 모델(window.__sayModel)로 그림. 숫자·말을 여기서 다시 짓지 않음 */
  SCREENS.say = function(){
    if (!window.__sayModel) return Promise.resolve(null);
    return Promise.all([window.__sayModel(), gj("archive/x/live_kr.json?" + Math.floor(Date.now() / 120000))]).then(function(r){
      var M = r[0], K = r[1]; if (!M) return null;
      var t0 = M.tiles[0], t1 = M.tiles[1], mood = moodOf(t0 ? t0.chg : 0);
      var SN = M.isT && K ? (K.snaps || []) : [], line = SN.length >= 3 ? {a: SN.map(function(x){ return x[3]; }), b: SN.map(function(x){ return x[4]; }), la: "코스피", lb: "코스닥", from: SN[0][0]} : null;
      var E = M.easy || null;
      var rows = E ? E.rows.map(function(x){ return {n: x.name, v: x.lab, s: (x.when ? "다시 사는 때: " + x.when : "") + (x.far ? " · " + x.far.replace(/^지금 [\d,.]+ · /, "") : "")}; })
        : M.rows.map(function(x){ return {n: x.name, v: x.share_txt, v2: x.dist_txt + (x.prev_txt ? " · " + x.prev_txt : ""), s: x.cond}; });
      var bots = E && E.bot.length ? E.bot.map(function(b){ return {n: b.name + " — " + ["아직 바닥 신호 아님", "바닥 근처일 수 있음", "바닥 가능성 높아짐", "바닥 다지는 중"][b.lv], s: b.t}; }) : [];
      var why = M.why.map(function(w){ return {n: w.k + " — " + w.t}; });
      // 🧮 11/30 A11/30-1 — 홈 「13곳 한 판」을 앱에서 고른 순서 그대로 (바닥 줄은 이 표에 들어가므로 따로 안 그림)
      var GR = E && E.grid && window.__sayGrid ? window.__sayGrid(E.grid) : null, LVS = ["아직 아님", "바닥 근처일 수 있음", "바닥 가능성 높아짐", "바닥 다지는 중"];
      var grows = GR ? GR.rows.map(function(x){ return {n: x.name + (x.lv != null ? " — " + LVS[x.lv] : ""), v: x.share == null ? "–" : "주식 " + x.share + "%", s: "오늘 " + (x.chg == null ? "–" : sg1(x.chg)) + (x.up6 != null ? " · 🎲 6개월 뒤 이익 " + Math.round(x.up6) + "%" : "") + (x.broke != null ? " · 저점 또 깸 " + Math.round(x.broke) + "%" : "")}; }) : [];
      if (grows.length){ bots = []; rows = rows.slice(0, 3); }
      return {kind: "screen", scene: "city_" + mood, mood: mood, title: "오늘 시장 한 장", sub: M.when,
        hero: t0 ? {l: "🇰🇷 코스피 " + t0.v, v: sg1(t0.chg), c: cOf(t0.chg), s: M.one.slice(0, 2).join(" · ")} : null,
        stats: [t1 ? {l: "코스닥 " + t1.v, v: sg1(t1.chg), c: cOf(t1.chg)} : null].filter(Boolean),
        blocks: [["note", {h: "🗣 오늘 한 문장 · " + M.word, t: E ? E.h1 + ". " + E.h2 + "." + (E.num ? " " + E.num : "") : (M.lead ? M.lead + ", " : "") + M.tail + (M.num ? " — " + M.num : ""), tone: M.word_key === "up" ? "info" : "warn", max: 5}],
          ["line", line],
          ["note", E && E.pick ? {h: "🎯 오늘의 한 수 · 규칙상", t: E.pick.h + ". " + E.pick.s + (E.pick.pace ? " · " + E.pick.pace : "") + ".", tone: "info", max: 4} : null],
          ["list", grows.length ? {title: "🧮 13곳 한 판 · " + GR.sort + " · 🎲 과거 비율이며 앞날 보장 아님", items: grows, rank: false, wrap2: true} : null],
          ["list", {title: E ? "📏 시장마다 주식을 얼마나 · 다시 사는 때" : "📏 지금 주식 몫 · 다시 늘리는 선까지 남은 거리", items: rows, rank: false, wrap2: true}],
          ["list", bots.length ? {title: "🔦 바닥인가요?", items: bots, rank: false, wrap2: true} : null],
          ["list", why.length ? {title: "🔎 " + (M.whyTitle || "오늘 장"), items: why, rank: false, wrap2: true} : null]],
        note: "종가 기준 규칙 판정 · 장중 숫자는 한국거래소 시세(10분마다) · 과거 기록에 따른 참고 자료"};
    });
  };
  function sg1(v){ return pct(v, 1); }
  function sendSay(){
    ask("오늘 시장 한 장", function(){
      toast("한 장 만드는 중…");
      SCREENS.say().then(function(C){ if (!C){ toast("오늘 자료를 못 가져왔어요"); return; } var nm = pbname(), sp = share(safeDraw(C, nm), C.title); cliDone(); return sp; })
        .catch(function(e){ console.warn(e); toast("만들지 못했어요"); });
    });
  }
  function sendKr(){
    ask("오늘 국장 한 장", function(){
      toast("한 장 만드는 중…");
      SCREENS.krday().then(function(C){ if (!C){ toast("오늘 국장 자료를 못 가져왔어요"); return; } var nm = pbname(), sp = share(safeDraw(C, nm), C.title); cliDone(); return sp; })
        .catch(function(e){ console.warn(e); toast("만들지 못했어요"); });
    });
  }
  /* 🧊 12/7 냉정 분석 9차 ⑫ — 다른 스크립트가 SCREENS 에 넣은 화면(예: pb1207.js 「오늘 같은 날 고객 한 장」)을 같은 받는 분·보내기 길로 */
  function sendScreen(key, title){
    if (!SCREENS[key]) return;
    ask(title || "한 장 보내기", function(){
      toast("한 장 만드는 중…");
      Promise.resolve(SCREENS[key]()).then(function(C){ if (!C){ toast("오늘 자료를 못 가져왔어요"); return; } var nm = pbname(), sp = share(safeDraw(C, nm), C.title); cliDone(); return sp; })
        .catch(function(e){ console.warn(e); toast("만들지 못했어요"); });
    });
  }
  function go(R, now){
    if (!now){ ask(R ? "이 상품 한 장 보내기" : "한 장 보내기", function(){ go(R, true); }); return; }
    var k = cur(), p = null;
    if (R) p = mkProduct(R);
    else if (k === "onepager"){ var ob = document.querySelector("[data-opstk]"); p = ob ? mkStock(ob.dataset.opstk, ob.dataset.nm) : null; if (!ob){ toast("종목을 하나 연 뒤 눌러 주세요"); return; } }
    else if (SCREENS[k]) p = SCREENS[k]();
    else if (k === "port") p = mkPort();
    else if (k === "home") p = mkMarket();
    if (!p){ if (TABS[k] === "상품") toast("보낼 상품을 하나 펼친 뒤 눌러 주세요"); else toast("이 화면은 한 장으로 못 만들어요"); return; }
    toast("한 장 만드는 중…");
    p.then(function(C){
      if (!C){ toast("자료를 못 가져왔어요"); return; }
      if (C.refuse){ toast(C.refuse); return; }
      var nm = pbname(), sp = share(safeDraw(C, nm), C.title); cliDone(); return sp;
    }).catch(function(e){ console.warn(e); toast("만들지 못했어요"); });
  }

  /* ───────────── 단추 ───────────── */
  function fab(){
    var k = cur(), b = document.getElementById("opbtn");
    if (!TABS[k] && !document.getElementById("sheet")){ if (b) b.remove(); return; }
    if (b){ b.classList.toggle("onsheet", !!document.getElementById("sheet")); return; }
    b = document.createElement("button"); b.id = "opbtn"; b.type = "button"; b.innerHTML = "📨 <span>보내기</span>"; b.setAttribute("aria-label", "보내기 — 한 장");
    b.onclick = function(ev){ ev.stopPropagation(); var k2 = cur(); if (k2 === "home" && !document.getElementById("sheet")) chooser(); else if (k2 === "onepager" && !document.getElementById("sheet")) go(null); else sendChooser(); };
    document.body.appendChild(b);
  }
  function rowBtns(){
    if (!window.__pdObj) return;
    [].forEach.call(document.querySelectorAll("#pdroot .pd-tap.on > .pd-x:not([data-op1])"), function(p){
      p.setAttribute("data-op1", "1"); var row = p.parentNode, R = __pdObj(row.dataset.x); if (!R || !R.o) return;
      if (R.k === "pv" || R.k === "pvl" || R.o.pv === true) return;
      var b = document.createElement("button"); b.className = "em-add op-row"; b.type = "button"; b.textContent = "📨 이 상품 한 장 보내기";
      b.onclick = function(ev){ ev.stopPropagation(); go(R); }; p.appendChild(b);
    });
  }
  var css = document.createElement("style");
  css.textContent = "#opbtn{position:fixed;left:16px;bottom:calc(env(safe-area-inset-bottom) + 74px);z-index:80;display:flex;align-items:center;gap:6px;border:1px solid var(--line);background:rgba(18,24,38,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:var(--text);font:inherit;font-size:14px;font-weight:800;padding:9px 14px;border-radius:999px;box-shadow:0 6px 24px rgba(0,0,0,.45)}" +
    "#opch{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.opc-s{width:100%;max-width:520px;max-height:85vh;overflow:auto;background:var(--panel);color:var(--text);border-radius:18px 18px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 20px);box-sizing:border-box}.opc-s h3{margin:0 0 12px;font-size:17px}" +
    ".opc-n{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--sub,#aab);margin:0 0 10px}.opc-rc{display:flex;flex-wrap:wrap;gap:6px;margin:-4px 0 8px}.opc-rc button{font:inherit;font-size:13px;font-weight:700;padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--panel2);color:var(--text)}.opc-rc button.on{border-color:var(--acc,#7c9cff);background:rgba(124,156,255,.18)}.opc-tip{margin:-2px 0 12px;font-size:12px;color:var(--mut,#8a94a8)}.opc-n input{flex:1;min-width:0;font:inherit;font-size:15px;padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:var(--panel2);color:var(--text)}" +
    ".opc-b{display:block;width:100%;text-align:left;font:inherit;font-size:16px;font-weight:800;padding:14px;margin:0 0 8px;border-radius:14px;border:1.5px solid var(--line);background:var(--panel2);color:var(--text)}.opc-b small{display:block;font-weight:500;font-size:12.5px;color:var(--sub,#aab);margin-top:3px}.opc-b.main,.opc-b.on{border-color:var(--acc,#7c9cff)}" +
    ".opc-wm{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:15px;font-weight:800;margin:4px 0 8px;padding:12px 14px;border-radius:14px;background:var(--panel2);border:1.5px solid var(--line)}" +
    ".opc-wm input{position:absolute;opacity:0;width:1px;height:1px}.opc-wm i{flex:none;width:50px;height:30px;border-radius:15px;background:#8a94a8;position:relative;transition:.2s}.opc-wm i:after{content:'';position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}" +
    ".opc-wm input:checked + i{background:#3fb950}.opc-wm input:checked + i:after{left:23px}" +
    ".opc-h{display:flex;justify-content:space-between;align-items:center;margin:10px 0 6px;font-size:13px;color:var(--sub,#aab)}.opc-h button{font:inherit;font-size:12.5px;background:none;border:1px solid var(--line);color:var(--text);border-radius:999px;padding:3px 10px}" +
    ".opc-list{display:flex;flex-direction:column;gap:4px;max-height:40vh;overflow:auto}.opc-r{display:flex;align-items:center;gap:8px;padding:9px 10px;border-radius:10px;background:var(--panel2);font-size:14px}.opc-r b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.opc-r small{color:var(--mut,#8a94a8);font-size:11.5px}.opc-r input{width:18px;height:18px}" +
    ".opc-go{display:block;width:100%;margin-top:10px;font:inherit;font-size:15px;font-weight:800;padding:13px;border-radius:14px;border:0;background:var(--acc,#7c9cff);color:#fff}.opc-go:disabled{opacity:.45}.opc-x{display:block;width:100%;margin-top:8px;font:inherit;font-size:14px;padding:10px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--text)}" +
    "#opready{position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}.opr-s{width:100%;max-width:520px;max-height:90vh;overflow:auto;background:var(--panel);color:var(--text);border-radius:18px 18px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 18px);box-sizing:border-box}.opr-s h3{margin:0 0 10px;font-size:17px}.opr-im{display:flex;gap:8px;overflow-x:auto;margin:0 0 12px}.opr-f{flex:1;padding:16px;border-radius:12px;background:var(--panel2);border:1px solid var(--line);font-weight:700;font-size:14px;word-break:break-all}.opr-c{flex:none;display:flex;flex-direction:column;gap:6px;align-items:stretch}.opr-one{font:inherit;font-size:13.5px;font-weight:800;padding:9px 8px;border-radius:10px;border:0;background:#fee500;color:#191919}.opr-one.done{background:var(--panel2);color:var(--sub)}.opr-im img{flex:none;height:min(42vh,360px);width:auto;border-radius:12px;border:1px solid var(--line);-webkit-touch-callout:default}.opr-go{display:block;width:100%;font:inherit;font-size:17px;font-weight:800;padding:15px;border-radius:14px;border:0;background:#fee500;color:#191919;margin:0 0 8px}.opr-sv{display:block;width:100%;font:inherit;font-size:15px;font-weight:700;padding:12px;border-radius:14px;border:1.5px solid var(--line);background:var(--panel2);color:var(--text)}.opr-n{margin:8px 0 4px;font-size:12.5px;color:var(--sub,#aab);text-align:center}.opr-x{display:block;width:100%;margin-top:6px;font:inherit;font-size:14px;padding:10px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--text)}" +
    "#opbtn.onsheet{z-index:100001}#opch{z-index:100002!important}#opbtn span{font-size:14px}:root[data-ui=light] #opbtn{background:#fff;color:#141a26;border-color:#dde2ea}#opbtn:active{transform:scale(.96)}.op-row{margin-top:8px}";
  document.head.appendChild(css);
  var T = null;
  function soon(){ if (!T) T = setTimeout(function(){ T = null; try { fab(); } catch(x) {} try { rowBtns(); } catch(x) {} }, 300); }
  try { new MutationObserver(soon).observe(document.body, {childList: true, subtree: true}); } catch(x) {}
  window.addEventListener("hashchange", soon);
  window.__onepage = {sendKr: sendKr, sendSay: sendSay, sendScreen: sendScreen, _say: function(){ return SCREENS.say(); }, _safeDraw: function(C, nm){ return safeDraw(C, nm); }, _tainted: function(c){ return tainted(c); }, ready: readySheet,
    /* 📨 11/23 A11/23-1 한 장 화면 미리보기(ux1123.js)가 받는 분·보내기 길을 그대로 쓰게 — 저장 원칙(보낸 뒤 비움 · 최근 8명 칩)은 여기 것 그대로 */
    _client: function(v){ if (v !== undefined) CLIENT = String(v || "").trim().slice(0, 20); return CLIENT; }, _cliRecent: cliRecent, _cliDone: cliDone, _share: share, _pbname: function(){ return ls("pbname") || ""; }, screens: SCREENS, dom: domScreen, sendChooser: sendChooser, go: go, draw: draw, chooser: chooser, _mkStock: mkStock, _mkMyEls: mkMyEls, _mkPin: mkPin, _goMany: goMany, _mkProduct: mkProduct, _mkPort: mkPort, _mkMarket: mkMarket};
  soon();
})();
