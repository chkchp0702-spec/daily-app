/* CH Investing — 🔍 11/05 뒤에서 (먼저 읽힘 · defer 아님)
   D14 화면 감시 묶기: 보정 스크립트 20개 남짓이 각자 MutationObserver 로 화면 전체를 지켜봄 → 콜백을 한 프레임(requestAnimationFrame)에 한 번씩 몰아서 부름.
       · 같은 프레임에 생긴 변화는 한꺼번에 · 앱이 뒤로 가 있으면(rAF 멈춤) 아무것도 안 돎 → 버벅임·배터리 줄임 · 다음 그림(paint) 전에 돌아서 깜빡임 없음
   D15 자료 한 곳으로: raw.githubusercontent.com(시황 저장소) 가 막히면(회사망 등) 같은 주소 github.io 의 archive/m/ 사본에서 받음 (tools/mirror.py · mirror.yml 30분마다) */
(function(){
  /* ── D14 ── */
  var MO = window.MutationObserver, RAF = window.requestAnimationFrame;
  if (MO && RAF && !MO.__hub){
    var pend = [], raf = 0, stat = window.__moStat = {obs: 0, calls: 0, frames: 0};
    var flush = function(){
      raf = 0; stat.frames++;
      var p = pend; pend = [];
      for (var i = 0; i < p.length; i++){ var w = p[i], q = w._q; w._q = []; w._in = 0;
        if (q.length){ stat.calls++; try { w._cb.call(w, q, w); } catch(e){ try { console.warn("MO", e); } catch(z) {} } } }
    };
    var Hub = function(cb){
      var self = this; this._cb = cb; this._q = []; this._in = 0; stat.obs++;
      this._o = new MO(function(rs){ for (var i = 0; i < rs.length; i++) self._q.push(rs[i]); if (!self._in){ self._in = 1; pend.push(self); } if (!raf) raf = RAF.call(window, flush); });
    };
    Hub.prototype.observe = function(t, o){ return this._o.observe(t, o); };
    Hub.prototype.disconnect = function(){ this._q = []; return this._o.disconnect(); };
    Hub.prototype.takeRecords = function(){ var r = this._q.concat(this._o.takeRecords()); this._q = []; return r; };
    Hub.__hub = 1; Hub.native = MO;
    window.MutationObserver = Hub;
  }

  /* ── 🩹 12/13 같은 값 다시 쓰기 막기 (사용자 「전체 시황 보다가 화면이 하얗게 나가」) ──
     원인 하나: 화면을 고치는 스크립트들이 바뀐 게 없어도 같은 속성·같은 글·같은 자리 옮기기를 계속 다시 씀 → 서로의 감시(MutationObserver)를 깨워
     초당 수백 번 「고침 → 감시 → 고침」이 돎(시황 화면 가만히 둬도 초당 약 600번) → 아이폰이 쉬지 못하고 메모리가 쌓여 흰 화면으로 죽음.
     처방: 결과가 똑같은 쓰기는 브라우저에 아예 넘기지 않음(화면·동작은 그대로, 감시만 안 깨움)
       · setAttribute 같은 값(src·href·srcdoc·value 등 다시 쓰면 다시 읽는 속성은 빼고) · textContent 같은 글 · 이미 그 자리인 appendChild·insertBefore */
  (function(){
    var EP = Element.prototype, NP = Node.prototype, RELOAD = /^(src|href|srcdoc|value|data|action|poster|checked|selected)$/i;
    var sa = EP.setAttribute;
    if (sa && !sa.__same){
      var nsa = function(n, v){ try { if (!RELOAD.test(n) && this.getAttribute(n) === String(v)) return; } catch(e) {} return sa.apply(this, arguments); };
      nsa.__same = 1; EP.setAttribute = nsa;
    }
    var td = Object.getOwnPropertyDescriptor(NP, "textContent");
    if (td && td.set && !td.set.__same){
      var ts = td.set, ntd = function(v){
        var t = v == null ? "" : String(v), c = this.childNodes;
        if (this.nodeType === 1 && (t === "" ? c.length === 0 : (c.length === 1 && c[0].nodeType === 3 && c[0].data === t))) return;
        return ts.call(this, v);
      };
      ntd.__same = 1; Object.defineProperty(NP, "textContent", {get: td.get, set: ntd, configurable: true, enumerable: td.enumerable});
    }
    var TP = window.DOMTokenList && DOMTokenList.prototype;
    if (TP && TP.toggle && !TP.toggle.__same){
      var tg = TP.toggle, ad = TP.add, rm = TP.remove;
      var ntg = function(n, f){ if (arguments.length > 1 && f !== undefined){ var on = !!f; if (this.contains(n) === on) return on; } return tg.apply(this, arguments); };
      var nad = function(){ for (var i = 0; i < arguments.length; i++) if (!this.contains(arguments[i])) return ad.apply(this, arguments); };
      var nrm = function(){ for (var i = 0; i < arguments.length; i++) if (this.contains(arguments[i])) return rm.apply(this, arguments); };
      ntg.__same = nad.__same = nrm.__same = 1; TP.toggle = ntg; TP.add = nad; TP.remove = nrm;
    }
    var ac = NP.appendChild, ib = NP.insertBefore;
    if (ac && !ac.__same){
      var nac = function(x){ if (x && x.parentNode === this && this.lastChild === x) return x; return ac.call(this, x); };
      nac.__same = 1; NP.appendChild = nac;
    }
    if (ib && !ib.__same){
      var nib = function(x, ref){ if (x && x.parentNode === this && ref !== undefined && (ref === null ? this.lastChild === x : (x.nextSibling === ref || x === ref))) return x; return ib.call(this, x, ref); };
      nib.__same = 1; NP.insertBefore = nib;
    }
  })();

  /* ── D15 ── */
  var F = window.fetch;
  if (F && !F.__mir){
    var RX = /^https:\/\/raw\.githubusercontent\.com\/chkchp0702-spec\/market-strategy-report\/main\/((?:market|brain|feeds|ledger)\/[^?#]+\.json)/;
    var BAD = 0;   // 한 번 막히면 이번 방문 동안은 바로 사본으로
    var mf = function(input, init){
      var u = typeof input === "string" ? input : (input && input.url) || "", m = RX.exec(u);
      if (!m) return F.apply(this, arguments);
      var alt = "archive/m/" + m[1] + "?" + Math.floor(Date.now() / 300000);
      var viaAlt = function(){ return F.call(window, alt, init).then(function(r){ if (!r.ok) throw new TypeError("mirror " + r.status); return r; }); };
      if (BAD > 1) return viaAlt();
      var self = this, args = arguments;
      return F.apply(self, args).then(function(r){ if (r.ok) return r; return viaAlt().catch(function(){ return r; }); },
        function(err){ BAD++; return viaAlt().catch(function(){ throw err; }); });
    };
    mf.__mir = 1; window.fetch = mf;
  }
})();

/* 🚚 11/27 플랜 B — 막힌 저장소(market-strategy-report) 자료를 오라클 서버에서 먼저 읽음
   서버(도쿄) = 같은 계산 공장이 그대로 돌며 같은 경로로 파일을 내보냄: raw…/main/<경로>  →  https://SRV/<경로>
   서버가 안 되면 원래 주소(→ 위 D15 사본)로 그대로 넘어감. GitHub 저장소가 풀려도 이 줄은 해가 없음. */
(function(){
  var F = window.fetch; if (!F || F.__srv) return;
  var SRV = "https://168-110-49-71.sslip.io/";
  var RX = /^https:\/\/raw\.githubusercontent\.com\/chkchp0702-spec\/market-strategy-report\/(?:refs\/heads\/)?main\/([^#]+)$/;
  var DOWN = 0;
  var sf = function(input, init){
    var u = typeof input === "string" ? input : (input && input.url) || "", m = RX.exec(u);
    if (!m || DOWN > 1) return F.apply(this, arguments);
    var self = this, args = arguments, su = SRV + m[1];
    return F.call(window, su, init).then(function(r){ if (r.ok) return r; return F.apply(self, args); },
      function(){ DOWN++; return F.apply(self, args); });
  };
  sf.__srv = 1; window.fetch = sf;
  window.__MSR_SRV = SRV;
})();

/* 🛡 11/18 16시 안정도 2차 (사용자 「안정화 시키랬지…」 — 오늘 첫 화면 큰 칸이 회색 뼈대로 멈춤)
   원인: 첫 화면 큰 칸은 자료 7개가 「다 와야」 그려지는데, 그중 오늘 한 장(pbcard.js)·여러 화면이 fetch 를 시간 제한 없이 직접 부름
   → 5G 가 잠깐 끊기면 응답이 영영 안 와서 뼈대가 그대로. 1차(getJSON 25초)는 getJSON 을 거치는 것만 막았음.
   고침: 앱 안 모든 자료 받기(GET · 이미 끊기 신호를 준 것 빼고)에 기본 15초 제한 — 넘으면 실패로 돌려 각 화면이 「못 불러왔어요/다시 시도」로 감. */
(function(){
  var F = window.fetch; if (!F || F.__to) return;
  var tf = function(input, init){
    var m = (init && init.method) || (input && input.method) || "GET";
    if (String(m).toUpperCase() !== "GET" || (init && init.signal) || typeof AbortController !== "function") return F.apply(this, arguments);
    var u = typeof input === "string" ? input : (input && input.url) || "";
    if (/ntfy\.sh|cdnjs|jsdelivr|\.pdf(\?|$)/.test(u)) return F.apply(this, arguments);   // 알림·라이브러리·PDF(큼)는 그대로
    var ac = new AbortController(), args = [input, Object.assign({}, init || {}, {signal: ac.signal})], self = this;
    return new Promise(function(ok, no){
      var t = setTimeout(function(){ try { ac.abort(); } catch(e) {} no(new TypeError("timeout 15s")); }, 15000);
      F.apply(self, args).then(function(r){ clearTimeout(t); ok(r); }, function(e){ clearTimeout(t); no(e); });
    });
  };
  tf.__to = 1; tf.__mir = F.__mir; window.fetch = tf;
})();

/* 🗣 12/7 한 목소리 (사용자 「한 어플에서 다른 목소리 안 나게 즉각즉각 다 통일시켜」)
   문제: 같은 시장의 주식 몫을 파일마다 다르게 말했음 — 12/7 15시 기준
     · S&P500·나스닥: say.json(첫 화면 · 💼 포트 규칙 · 11/24 결정) 「주식 100%」 ↔ bear.json(계기판)·analog_pick 「주식 0% · 현금 100%」
     · 과창판50: say.json·bear.json(종가 기준) 「주식 100%」 ↔ analog_pick(장중 값) 「주식 0%」
   풀이: 원본 하나 = say.json(종가 기준 · 미국은 포트 규칙). 앱이 bear.json·analog_pick.json·analog.json 을 받는 그 순간
         say.json 과 다른 주식 몫을 say.json 값으로 고쳐서 넘김 → 어느 화면이든 같은 숫자. 서버 계산·파일은 건드리지 않음.
     · 다음 조건 글: 미국은 say.json us.cond · 나머지는 bear.json 안 analog(종가로 다시 판정한 것)의 next
     · 고친 자리엔 원래 값을 *_raw 로 남김(연구 화면·검사용) · say.json 을 못 받으면 아무것도 안 고치고 원래대로
   서버(sslip)·GitHub·사본(archive/m · archive/mb) 어느 경로로 받든 같은 자리에서 고침.
   + 두뇌 글(brain/state.json)·홈(market/home.json)·고객 답(market/qa.json) 속 「<시장> 주식 n%」 숫자도 say.json 과 다르면 고침. */
(function(){
  var F = window.fetch; if (!F || F.__one) return;
  var RX = /(^|\/)(?:market\/(bear|analog_pick|analog|home|qa)|brain\/(state))\.json(\?|#|$)/;
  // 글 속 「코스닥 주식 50%」 같은 숫자도 say.json 과 같게 (두뇌 글·홈·고객 답 — 12/7 코스닥 75% 인데 50% 로 남아 있던 것)
  var NM = {"코스피": "kospi", "코스닥": "kosdaq", "S&P500": "sp500", "S&P": "sp500", "나스닥100": "nasdaq", "나스닥": "nasdaq", "미국": "us", "닛케이225": "nikkei", "닛케이": "nikkei", "상해종합": "shanghai", "상해": "shanghai", "심천성분": "shenzhen", "심천": "shenzhen", "항셍테크": "hstech", "항셍 H주": "hscei", "H주": "hscei", "항셍": "hsi", "과창판50": "star50", "과창판": "star50", "창업판": "chinext", "미국 반도체": "sox"};
  var TX = /(미국 반도체|항셍테크|항셍 H주|나스닥100|닛케이225|상해종합|심천성분|과창판50|S&P500|코스피|코스닥|S&P|나스닥|미국|닛케이|상해|심천|H주|항셍|과창판|창업판)( ?)주식 (\d+)%( · 현금 \d+%)?/g;
  function fixText(s, S){
    var n = 0;
    var out = s.replace(TX, function(all, nm, sp, v, cash){
      var k = NM[nm], sh = k === "us" ? (S.us && S.us.share) : S.shares[k];
      if (sh == null || +v === sh) return all;
      n++; return nm + sp + "주식 " + sh + "%" + (cash ? " · 현금 " + (100 - sh) + "%" : "");
    });
    return [out, n];
  }
  function fixTexts(o, S){
    var n = 0;
    (function walk(x){
      if (!x || typeof x !== "object") return;
      for (var k in x){ if (!Object.prototype.hasOwnProperty.call(x, k) || /_raw$/.test(k)) continue;
        var v = x[k];
        if (typeof v === "string"){ var r = fixText(v, S); if (r[1]){ x[k] = r[0]; n += r[1]; } }
        else if (v && typeof v === "object") walk(v);
      }
    })(o);
    if (n) o.one_voice = {by: "say.json", at: S.at, fixed_text: n};
    return o;
  }
  var C = {};
  function getJ(u){
    var k = u.replace(/\?.*$/, ""), now = Date.now(), c = C[k];
    if (c && now - c.t < 120000) return c.p;
    var p = F.call(window, u).then(function(r){ if (!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
    C[k] = {t: now, p: p}; return p;
  }
  function pct(s){ return 100 - s; }
  function fixAdvice(t, share){
    return typeof t === "string" ? t.replace(/지금 주식 \d+% · 현금 \d+%/, "지금 주식 " + share + "% · 현금 " + pct(share) + "%") : t;
  }
  function setNext(t, nx){ return typeof t === "string" && nx ? t.replace(/다음: .*$/, "다음: " + nx) : t; }
  function isUS(S, k){ return !!(S.us && S.us.keys && S.us.keys.indexOf(k) >= 0); }
  function fixBear(B, S){
    var n = 0;
    [].concat(B.markets || [], B.more || []).forEach(function(m){
      var sh = S.shares[m.key]; if (sh == null || m.cash == null || pct(m.cash) === sh) return;
      var us = isUS(S, m.key), nx = us ? S.us.cond : (m.analog && m.analog.stock === sh ? m.analog.next : null);
      m.cash_raw = m.cash; m.advice_raw = m.advice;
      m.cash = pct(sh); m.to = sh >= 50 ? "주식" : "현금";
      m.advice = us ? (m.name || m.key) + " 💼 포트 규칙(11/24 「미국 줄은 포트와 같은 말로」) — 지금 주식 " + sh + "% · 현금 " + pct(sh) + "%" + (nx ? " · 다음: " + nx : "")
                    : setNext(fixAdvice(m.advice, sh), nx);
      if (m.ladder && m.ladder.length){ m.ladder_raw = m.ladder; m.ladder = [[m.cash, "🔁 지금"]].concat(nx ? [[us ? 50 : (sh ? 100 : 0), "다음: " + nx]] : []); }
      if (us && m.rule && m.rule.name && m.rule.name.indexOf("💼") < 0) m.rule.name_raw = m.rule.name, m.rule.name = "💼 포트 규칙(11/24 「미국 줄은 포트와 같은 말로」) — " + String(S.us.note || S.us.cond).replace(/^💼[^—]*— /, "");
      if (m.analog && m.analog.stock !== sh){ m.analog.stock_raw = m.analog.stock; m.analog.stock = sh; m.analog.cash = pct(sh); if (nx){ m.analog.next_raw = m.analog.next; m.analog.next = nx; } }
      if (us && m.hold && m.hold.act){ m.hold.act_raw = m.hold.act; m.hold.act = "💼 포트 규칙: " + S.us.cond; }
      n++;
    });
    if (n) B.one_voice = {by: "say.json", at: S.at, fixed: n};
    return B;
  }
  function fixPick(p, S, BM){
    if (!p || !p.key) return 0;
    var sh = S.shares[p.key]; if (sh == null || p.stock == null || p.stock === sh) return 0;
    var nx = isUS(S, p.key) ? S.us.cond : (BM[p.key] && BM[p.key].analog && BM[p.key].analog.stock === sh ? BM[p.key].analog.next : null);
    p.stock_raw = p.stock; p.stock = sh; p.cash = pct(sh);
    if (nx){ p.next_raw = p.next; p.next = nx; }
    p.why = (p.why ? p.why + " · " : "") + "🗣 앱 한 목소리: " + (isUS(S, p.key) ? "💼 포트 규칙" : "종가 기준") + " 주식 " + sh + "% (닮은 장 계산 그대로면 " + p.stock_raw + "%)";
    return 1;
  }
  function fixAnalog(A, S, B, isPick){
    var BM = {}; if (B) [].concat(B.markets || [], B.more || []).forEach(function(m){ BM[m.key] = m; });
    var n = 0, ms = A.markets || [];
    (Array.isArray(ms) ? ms : Object.keys(ms).map(function(k){ return ms[k]; })).forEach(function(m){ n += fixPick(isPick ? m : m.pick, S, BM); });
    if (n) A.one_voice = {by: "say.json", at: S.at, fixed: n};
    return A;
  }
  var of = function(input, init){
    var u = typeof input === "string" ? input : (input && input.url) || "", m = RX.exec(u);
    var meth = (init && init.method) || (input && input.method) || "GET";
    if (!m || String(meth).toUpperCase() !== "GET") return F.apply(this, arguments);
    var kind = m[2] || m[3], root = u.replace(/(?:market|brain)\/[a-z_]+\.json[^#]*$/, ""), base = root + "market/";
    var self = this, args = arguments;
    return F.apply(self, args).then(function(r){
      if (!r.ok) return r;
      var hd = r.headers, cl = r.clone();
      return Promise.all([cl.json().catch(function(){ return null; }), getJ(base + "say.json?" + Math.floor(Date.now() / 120000)),
                          (kind === "analog" || kind === "analog_pick") ? getJ(base + "bear.json?" + Math.floor(Date.now() / 120000)) : null]).then(function(x){
        var D = x[0], S = x[1], B = x[2];
        if (!D || !S || !S.shares) return r;
        try {
          if (kind === "bear") fixBear(D, S);
          else if (kind === "analog" || kind === "analog_pick"){ if (B) fixBear(B, S); fixAnalog(D, S, B, kind === "analog_pick"); }
          else fixTexts(D, S);
        } catch(e){ return r; }
        if (!D.one_voice) return r;
        return new Response(JSON.stringify(D), {status: 200, statusText: "OK", headers: {"Content-Type": "application/json; charset=utf-8"}});
      }, function(){ return r; });
    });
  };
  of.__one = 1; of.__mir = F.__mir; of.__to = F.__to; window.fetch = of;
  window.__oneVoice = {fixBear: fixBear, fixAnalog: fixAnalog, fixTexts: fixTexts};
})();

/* 🛡 11/18 안정도 (사용자 「어플 안정도를 좀 높여 포괄적으로」)
   ① 오류 수집: 실제 휴대폰에서 난 자바스크립트 오류를 모아(이름·입력값·따옴표 속 글자는 지움) 10분에 한 번 · 앱을 내릴 때 익명으로 보냄
      → usage.py 가 archive/x/errors.json 에 날짜·버전별로 쌓고 🩺 건강검진이 문제로 셈. 전엔 휴대폰 오류를 우리가 알 길이 없었음.
   ② 묶음 스스로 고치기: app.bNN.js 는 파일 30여 개를 이어 붙인 것이라, 중간 파일 하나가 시작하다 오류를 내면 그 조각의 나머지 파일이 통째로 안 돌았음
      (시험: 조각 3 중간 오류 → 시황 카드 28장 → 15장). bundle.py 가 파일마다 __bk(번호) 표식을 넣으니,
      조각이 도중에 멈추면 같은 조각을 저장본에서 다시 읽어 「멈춘 파일 다음부터」 이어서 실행 → 오류 난 파일 하나만 빠지고 나머지는 그대로. 평소엔 하는 일 없음(속도 그대로). */
(function(){
  var DEV = function(){ try { var d = localStorage.getItem("us_dev"); if (!d){ d = Math.random().toString(36).slice(2, 10); localStorage.setItem("us_dev", d); } return d; } catch(x) { return "x"; } };
  var BUF = {}, NB = 0, SENT = 0, T = null;
  function clean(s){
    return String(s || "").replace(/"[^"]*"|'[^']*'|`[^`]*`|“[^”]*”/g, "…").replace(/\d{3,}/g, "#").replace(/https?:\/\/[^\s)]+\/([^\/\s?)]+)(\?[^\s)]*)?/g, "$1").replace(/\s+/g, " ").trim().slice(0, 150);
  }
  function file(s){ s = String(s || ""); var m = /([^\/?#]+\.js)/.exec(s); return m ? m[1] : (s ? "inline" : ""); }
  function flush(){
    T = null; var ks = Object.keys(BUF); if (!ks.length || SENT >= 4) return;
    // 🩹 11/30 자동 검진(로봇 브라우저)은 실사용 오류로 안 셈 — 검진이 화면을 내린 뒤 다시 여는 것이 날마다 「읽던 중 다시 열림」으로 찍혔음(같은 자리 y824·y1361 반복)
    try { if (navigator.webdriver || /HeadlessChrome|Playwright|puppeteer/i.test(navigator.userAgent)){ BUF = {}; return; } } catch(x) {}
    var day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    var body = JSON.stringify({k: "err", d: DEV(), day: day, v: (typeof APPV !== "undefined" ? APPV : ""), e: ks.slice(0, 12).map(function(k){ return BUF[k]; })});
    BUF = {}; SENT++;
    try { fetch("https://ntfy.sh/chkchp-ch-open", {method: "POST", body: body.slice(0, 3900), headers: {"Title": "err"}, keepalive: true}).catch(function(){}); } catch(x) {}
  }
  var chErr = window.chErr = function(kind, msg, src, extra){
    try {
      var m = clean(msg); if (!m) return;
      if (/^Script error\.?$|ResizeObserver loop|Non-Error promise rejection captured|AbortError|The operation was aborted|NotAllowedError|play\(\) request|cancell?ed/i.test(m)) return;
      if (/extension:\/\/|safari-web-extension|webkit-masked-url/i.test(String(src || ""))) return;
      var tab = (typeof cur !== "undefined" && cur) || (location.hash || "#").slice(1, 13);
      var k = kind + "|" + m + "|" + file(src);
      if (BUF[k]){ BUF[k].n++; return; }
      if (++NB > 30) return;   // 한 번 열 때 30가지까지만
      BUF[k] = {k: kind, m: m, s: file(src) + (extra || ""), t: String(tab).slice(0, 12), n: 1};
      if (!T) T = setTimeout(flush, NB === 1 ? 8000 : 600000);
    } catch(x) {}
  };
  document.addEventListener("visibilitychange", function(){ if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("pagehide", flush);

  /* ── ② 묶음 스스로 고치기 ── */
  var BK = window.__BKS = {last: -1, run: 0, ok: {}, names: {}, healed: []};
  window.__bs = function(c, first, names, lines){ BK.run = c; BK.last = first - 1; BK.names[c] = {first: first, list: names || [], lines: lines || []}; };
  // 🛡 11/19 오류 줄(app.b01.js:381)을 원래 파일 이름(compass.js)으로 — 묶음 이름만으론 9개 파일 중 어디인지 몰라 못 고치던 것(11/18 「app.b01.js」 11번)
  var srcOf = window.__srcOf = function(stack, dflt){
    try {
      var m = /app\.b(\d+)\.js(?:\?[^:\s)]*)?:(\d+):/.exec(String(stack || "")); if (!m) return dflt;
      var info = BK.names[+m[1]], ln = +m[2]; if (!info || !info.lines || !info.lines.length) return dflt;
      for (var i = info.lines.length - 1; i >= 0; i--) if (ln >= info.lines[i]) return info.list[i] || dflt;
    } catch(z) {}
    return dflt;
  };
  window.__bk = function(n){ BK.last = n; };
  window.__be = function(c){ BK.ok[c] = 1; if (BK.run === c) BK.run = 0; };
  function heal(c, src){
    var info = BK.names[c] || {first: 0, list: []}, txt = null;
    try { var x = new XMLHttpRequest(); x.open("GET", src, false); x.send(); if (x.status >= 200 && x.status < 300) txt = x.responseText; } catch(e) {}
    if (!txt) return false;
    for (var guard = 0; guard < 40 && !BK.ok[c]; guard++){
      var bad = BK.last + 1, mark = "\n__bk(" + bad + ");\n", at = txt.indexOf(mark);
      var nm = info.list[bad - info.first] || ("#" + bad);
      BK.healed.push(nm);
      if (at < 0) return false;
      try { (0, eval)(txt.slice(at + mark.length) + "\n//# sourceURL=" + src.split("?")[0].split("/").pop() + "-heal" + guard + ".js"); }
      catch(e2){ chErr("load", (e2 && e2.message) || e2, src, " · " + (info.list[BK.last + 1 - info.first] || "")); }
    }
    return !!BK.ok[c];
  }
  window.addEventListener("error", function(ev){
    var src = String(ev.filename || ""), m = /\/app\.b(\d+)\.js/.exec(src), c = m ? +m[1] : 0;
    var live = false; try { live = String(new Error().stack || "").indexOf("app.b" + (c < 10 ? "0" : "") + c + ".js") >= 0; } catch(z) {}   // 아직 그 조각이 돌고 있음(이벤트 안 오류) → 멈춘 게 아님
    if (c && BK.run === c && !BK.ok[c] && !live){   // 조각이 시작은 했는데 끝 표식 전에 멈춤 = 그 조각 안 파일 하나가 시작하다 오류
      var info = BK.names[c] || {first: 0, list: []}, nm = info.list[BK.last + 1 - info.first] || "";
      chErr("load", (ev.error && ev.error.message) || ev.message, src, " · " + nm);
      heal(c, src);
      return;
    }
    // 🔧 11/20 묶음 조각(app.bNN.js)을 통째로 못 받으면 그 조각의 화면(📰 피드 등)이 모두 「… is not defined」 → 1.5초 뒤 한 번 다시 받고, 오류 띠가 떠 있으면 그 화면을 다시 그림
    var tsrc = (ev.target && ev.target !== window && ev.target.tagName === "SCRIPT") ? String(ev.target.src || "") : "", tb = /\/app\.b(\d+)\.js/.exec(tsrc);
    if (tb && !BK.ok[+tb[1]] && !(BK.rt = BK.rt || {})[tb[1]]){
      BK.rt[tb[1]] = 1; chErr("load", "조각 못 받음 → 다시 받기", tsrc, "");
      setTimeout(function(){
        var s = document.createElement("script"); s.src = tsrc;
        s.onload = function(){ try { var b = document.getElementById("stabbar"); if (b && window.cur && typeof window.go === "function"){ b.remove(); window.go(window.curKey ? curKey() : window.cur); } } catch(z) {} };
        document.body.appendChild(s);
      }, 1500);
      return;
    }
    if (ev.target && ev.target !== window && (ev.target.src || ev.target.href)){ return; }   // 그림·스크립트 못 받음은 따로 안 셈(너무 흔함)
    chErr("js", (ev.error && ev.error.message) || ev.message, srcOf(ev.error && ev.error.stack, src));
  }, true);
  window.addEventListener("unhandledrejection", function(ev){
    var r = ev.reason, msg = r && (r.message || (typeof r === "string" ? r : "")) || "";
    if (!msg) return;                        // throw 0 같은 「못 받음」 표시는 셈하지 않음
    var net = /Failed to fetch|Load failed|NetworkError|network connection|timed? ?out|offline/i.test(msg);
    chErr(net ? "net" : "promise", msg, r && r.stack ? srcOf(r.stack, (/([^\/\s(]+\.js)/.exec(r.stack) || [])[1]) : "");
  });
})();

/* 📅 11/28 날짜 지난 칸 바로잡기 (사용자 「왜 24일로 나오는 것들이 이리 많아? 싹 다 검사하고 고칠 수 있는 거 고쳐」)
   🔦 바닥 점검표의 「외국인 매도 멈춤」 칸은 서버가 아침 리포트 장부(11/24 이후 멈춤)에서 외국인 숫자를 가져와 「11/24 기준」으로 남아 있었음.
   → 앱이 매일 직접 받는 archive/x/flow_kr.json(KRX 투자자별 · 코스피·코스닥 최근 20거래일)이 더 새것이면 그 숫자로 칸을 다시 씀.
   규칙은 서버와 같음: 연속 순매수 3일 이상 = 켜짐 · 1~2일 = 절반 · 0일 = 꺼짐 · 20일 누적 = 20거래일 합. 칸 상태가 바뀌면 칸 수(n/7)도 다시 셈.
   floor_check.json · bear.json(계기판 안 점검표) 둘 다 · 서버 값이 더 새것이면 손대지 않음. */
(function(){
  var F = window.fetch; if (!F || F.__fresh) return;
  var RX = /\/market\/(floor_check|bear)\.json(\?|$)/, MK = {kospi: "KOSPI", kosdaq: "KOSDAQ"}, FLP = null, FLT = 0;
  function flow(){
    if (!FLP || Date.now() - FLT > 600000){ FLT = Date.now();
      FLP = F.call(window, "archive/x/flow_kr.json?" + Math.floor(Date.now() / 600000)).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); }
    return FLP;
  }
  function md(s){ s = String(s || ""); var m = /(\d{4})-(\d\d)-(\d\d)/.exec(s); if (m) return [+m[2], +m[3]]; m = /(\d{1,2})\/(\d{1,2})/.exec(s); return m ? [+m[1], +m[2]] : null; }
  function newer(a, b){ return !b || a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]) || (a[0] < 3 && b[0] > 10); }   // 해 넘김(1·2월 vs 11·12월)
  function fix(o, FL){
    var col = MK[o.key], L = col && FL && FL.mkt && FL.mkt[col]; if (!L || !L.length || !o.cells) return 0;
    var last = md(L[0].d), n = 0;
    o.cells.forEach(function(c){
      if (!c || c.k !== "외국인 매도 멈춤" || !last || !newer(last, md(c.asof))) return;
      var s = 0; for (var i = 0; i < L.length && (+L[i].f || 0) > 0; i++) s++;
      var sum = 0; L.slice(0, 20).forEach(function(x){ sum += +x.f || 0; });
      var st = s >= 3 ? "on" : s >= 1 ? "half" : "off", t = (sum / 1e12).toFixed(1);
      c.d = (s ? s + "일 연속 순매수" : "마지막 날 순매도(연속 순매수 0일)") + " · " + L.slice(0, 20).length + "일 누적 " + (sum > 0 ? "+" : "") + t + "조" + (s >= 3 ? " · 조건 충족" : " · 3일 연속 순매수 필요");
      c.asof = last[0] + "/" + last[1]; c.src = "앱 KRX 투자자별"; if (c.st !== st){ c.st = st; n++; }
    });
    if (n){   // 칸 상태가 바뀌었으면 칸 수 다시 셈
      var cnt = {on: 0, half: 0, off: 0}, sell = 0, conf = 0, ns = 0, nc = 0;
      o.cells.forEach(function(c){ if (cnt[c.st] != null) cnt[c.st]++; if (c.g === "sell"){ ns++; if (c.st === "on") sell++; } if (c.g === "conf"){ nc++; if (c.st === "on") conf++; } });
      o.on = cnt.on; o.half = cnt.half; o.off = cnt.off; o.sell_on = sell; o.conf_on = conf;
      if (typeof o.line === "string") o.line = o.line.replace(/(팔 사람은 다 팔았나 )\d+\/\d+/, "$1" + sell + "/" + ns).replace(/(살 사람이 들어왔나 )\d+\/\d+/, "$1" + conf + "/" + nc);
    }
    return 1;
  }
  function walk(o, FL, d){
    if (!o || typeof o !== "object" || d > 6) return 0; var k = 0;
    if (o.cells && MK[o.key]) k += fix(o, FL);
    for (var p in o) if (Object.prototype.hasOwnProperty.call(o, p) && o[p] && typeof o[p] === "object") k += walk(o[p], FL, d + 1);
    return k;
  }
  var ff = function(input, init){
    var u = typeof input === "string" ? input : (input && input.url) || "";
    if (!RX.test(u) || /_log|_bt/.test(u)) return F.apply(this, arguments);
    return Promise.all([F.apply(this, arguments), flow()]).then(function(a){
      var r = a[0], FL = a[1]; if (!r || !r.ok || !FL) return r;
      return r.clone().json().then(function(j){
        try { if (!walk(j, FL, 0)) return r; } catch(e){ return r; }
        return new Response(JSON.stringify(j), {status: 200, headers: {"Content-Type": "application/json"}});
      }).catch(function(){ return r; });
    });
  };
  ff.__fresh = 1; ff.__mir = F.__mir; ff.__to = F.__to; window.fetch = ff;
})();

/* 📏 11/30 사용자 「과창판 실제 지수로 · 나스닥도 이름 통일」
   서버 계기판(bear.json)·바닥 점검표(floor_check.json)의 과창판50 등 중국·홍콩 7곳은 대신 쓰는 시세라 실제 지수와 달랐고(11/27 서버 1,447 · 실제 1,346),
   「나스닥」은 계기판이 나스닥 종합 · 점검표가 나스닥100 으로 서로 다른 지수였음. 서버 프로그램은 받은편지함으로 못 바꾸니(자료 파일만 받음)
   → 앱이 두 파일을 받는 순간 한 곳에서 archive/x/live_ix.json(ix_real.py · 텐센트·야후 실제 지수 일봉)으로 바꿔 끼움 — 계기판·바닥 점검표·오늘·닮은 장이 모두 같은 값.
   바꾸는 것: 종가·20/50/200일선·60일 저점·고점 대비 · 선 넘김 규칙 몫(중국·홍콩만 — 50일선/200일선 종가 하루 규칙) · 점검표의 가격 칸 4개(깊이 글자·저점 다지기·20/50일선 회복·200일선 회복) → 칸 수·판정 다시 셈.
   그대로 두는 것: RSI·급락일·신용·자금 같은 나머지 칸 · 미국 규칙 몫(💼 포트 규칙). 실제 지수가 서버 날짜보다 옛것이거나 5일 넘게 묵으면 손대지 않음. */
(function(){
  var F = window.fetch; if (!F || F.__real) return;
  var RX = /\/market\/(floor_check|bear)\.json(\?|$)/, CNHK = {shanghai: 1, shenzhen: 1, star50: 1, chinext: 1, hsi: 1, hscei: 1, hstech: 1}, P = null, T = 0;
  var HEAD = {gray: "⚪ 아직 바닥 신호 아님", orange: "🟠 바닥 구간일 수 있음 · 확인 전", yellow: "🟡 바닥 가능성 높아짐", green: "🟢 바닥 확인 쪽"};
  function ix(){
    if (!P || Date.now() - T > 300000){ T = Date.now();
      P = F.call(window, "archive/x/live_ix.json?" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; }); }
    return P;
  }
  function cm(x){ return x >= 1000 ? Math.round(x).toLocaleString("en-US") : (Math.round(x * 10) / 10).toLocaleString("en-US"); }
  function pc(a, b){ var v = (a / b - 1) * 100; return (v >= 0 ? "+" : "") + v.toFixed(1) + "%"; }
  function md(d){ var m = /\d{4}-(\d\d)-(\d\d)/.exec(String(d || "")); return m ? (+m[1]) + "/" + (+m[2]) : ""; }
  function lines(s, r){ return String(s).replace(/(20|50|200)일선\(([\d,.]+)\)/g, function(a, n){ var v = r["m" + n]; return v > 0 ? n + "일선(" + cm(v) + ")" : a; }); }
  function share(k, r){ var c = r.close, a50 = c > r.m50, a200 = c > r.m200;
    return k === "a50" ? (a50 ? 100 : 0) : k === "a200" ? (a200 ? 100 : 0) : k === "half200" ? 50 + (a200 ? 50 : 0) : k === "half5020" ? 50 + (a50 ? 25 : 0) + (a200 ? 25 : 0) : null; }
  function nextTxt(k, st, r){
    if (k === "a50") return st >= 100 ? "50일선(" + cm(r.m50) + ") 아래로 내려가면 현금" : "50일선(" + cm(r.m50) + ") 위로 올라오면 주식";
    if (k === "a200") return st >= 100 ? "200일선(" + cm(r.m200) + ") 아래로 내려가면 현금" : "200일선(" + cm(r.m200) + ") 위로 올라오면 주식";
    if (k === "half200") return st >= 100 ? "200일선(" + cm(r.m200) + ") 아래로 내려가면 절반 현금" : "200일선(" + cm(r.m200) + ") 위로 올라오면 나머지 절반도 주식";
    if (k === "half5020") return "50일선(" + cm(r.m50) + ") · 200일선(" + cm(r.m200) + ") 위로 올라올 때마다 4분의 1씩 더";
    return "";
  }
  function fixMarket(m, r){
    var old = m.close, k0 = m.close > 0 ? r.close / m.close : 1;
    m._srv = old; m._real = r.asof; m.close = r.close; m.asof = r.asof;
    ["m20", "m50", "m200"].forEach(function(f){ if (r[f] > 0) m[f] = r[f]; });
    if (typeof m.low60 === "number" && r.low60) m.low60 = r.low60.v;
    if (m.hi != null && r.hi250) m.hi = r.hi250;
    if (m.dd != null && r.dd != null) m.dd = r.dd;
    if (m.key === "nasdaq"){ m.name = "나스닥100"; if (m.analog) m.analog.name = "나스닥100"; if (typeof m.advice === "string") m.advice = m.advice.replace(/^나스닥(?!100)/, "나스닥100"); }
    var a = m.analog, k = a && a.k;
    if (CNHK[m.key] && k && m.cash != null){
      var st = share(k, r);
      if (st != null){
        var was = 100 - (+m.cash || 0);
        m.cash = 100 - st; if (a){ a.stock = st; a.cash = 100 - st; a.next = nextTxt(k, st, r); }
        if (typeof m.advice === "string") m.advice = m.advice.replace(/지금 주식 \d+% · 현금 \d+%/, "지금 주식 " + st + "% · 현금 " + (100 - st) + "%").replace(/다음: .*$/, "다음: " + (a ? a.next : ""));
        if (was !== st) m._realMove = {from: was, to: st};
      }
    }
    if (typeof m.advice === "string") m.advice = lines(m.advice, r);
    if (a && typeof a.next === "string") a.next = lines(a.next, r);
    try {   // 남은 거리 그림(meet) — 선 높이·거리·위/아래
      (m.meet && m.meet.lines || []).forEach(function(L){
        var lv = r[L.k]; if (!(lv > 0)) return;
        var above = r.close > lv; if (above !== L.above){ L.days = null; L.date = null; }
        L.lv = Math.round(lv * 10) / 10; L.px = r.close; L.need = Math.round((lv / r.close - 1) * 1000) / 10; L.above = above;
        if (L.hist && k0 !== 1) L.hist = L.hist.map(function(p){ return [Math.round(p[0] * k0 * 10) / 10, Math.round(p[1] * k0 * 10) / 10]; });
      });
      if (m.meet) m.meet.asof = r.asof;
    } catch(e) {}
  }
  function fixFloor(f, r){
    var c = r.close; f._srv = f.close; f.close = c; f.asof = r.asof; if (f.key === "nasdaq") f.name = "나스닥100";
    if (r.low60){ f.low = r.low60.v; f.low_d = r.low60.d; }
    (f.cells || []).forEach(function(x){
      if (x.st === "na") return;
      if (x.k === "깊이" && r.m200 > 0) x.d = String(x.d).replace(/200일선보다\s*[-−+]?\d+(?:\.\d+)?%/, "200일선보다 " + pc(c, r.m200));
      else if (x.k === "저점 다지기" && r.low60){ var n = r.low60.days; x.st = n >= 10 ? "on" : n >= 5 ? "half" : "off"; x.d = "종가 저점 " + cm(r.low60.v) + "(" + md(r.low60.d) + ") 뒤 " + n + "거래일째 안 깨짐 · 10거래일 필요"; }
      else if (x.k === "20일선·50일선 회복" && r.m20 > 0 && r.m50 > 0){ x.st = c > r.m20 && c > r.m50 ? "on" : c > r.m20 ? "half" : "off"; x.d = "20일선 " + cm(r.m20) + "(" + pc(c, r.m20) + ") · 50일선 " + cm(r.m50) + "(" + pc(c, r.m50) + ")"; }
      else if (x.k === "200일선 회복" && r.m200 > 0){ x.st = c > r.m200 ? (x.st === "on" ? "on" : "half") : "off"; x.d = String(x.d).replace(/^200일선 [\d,.]+\([^)]*\)/, "200일선 " + cm(r.m200) + "(" + pc(c, r.m200) + ")"); }
      else return;
      x.src = "앱 실제 지수 " + md(r.asof);
    });
    var cnt = {on: 0, half: 0, off: 0}, sell = 0, conf = 0, ns = 0, nc = 0;
    (f.cells || []).forEach(function(x){ if (cnt[x.st] != null) cnt[x.st]++; if (x.st === "na") return; if (x.g === "sell"){ ns++; if (x.st === "on") sell++; } if (x.g === "conf"){ nc++; if (x.st === "on") conf++; } });
    f.on = cnt.on; f.half = cnt.half; f.off = cnt.off; f.sell_on = sell; f.conf_on = conf;
    var lv = conf >= 5 ? "green" : conf >= 3 && sell >= 4 ? "yellow" : sell >= 4 ? "orange" : "gray";
    if (lv !== f.lv){ f._realLv = f.lv; f.lv = lv; f.head = HEAD[lv]; }
    f.line = "팔 사람은 다 팔았나 " + sell + "/" + ns + " · 살 사람이 들어왔나 " + conf + "/" + nc;
  }
  function ok(r, asof){ return r && r.close > 0 && (!asof || String(r.asof) >= String(asof).slice(0, 10)); }
  function walk(o, X, d){
    if (!o || typeof o !== "object" || d > 6) return 0; var n = 0, r = o.key && X[o.key];
    if (r && o.cells && ok(r, o.asof)){ fixFloor(o, r); n++; }
    else if (r && o.m50 != null && o.close > 0 && ok(r, o.asof)){ fixMarket(o, r); n++; }
    for (var p in o) if (Object.prototype.hasOwnProperty.call(o, p) && o[p] && typeof o[p] === "object") n += walk(o[p], X, d + 1);
    return n;
  }
  function fresh(L){ if (!L || !L.ix || !L.at) return null; var t = Date.parse(String(L.at).replace(" ", "T") + ":00+09:00"); return t > 0 && Date.now() - t > 5 * 864e5 ? null : L.ix; }
  var rf = function(input, init){
    var u = typeof input === "string" ? input : (input && input.url) || "";
    if (!RX.test(u) || /_log|_bt/.test(u)) return F.apply(this, arguments);
    return Promise.all([F.apply(this, arguments), ix()]).then(function(a){
      var r = a[0], X = fresh(a[1]); if (!r || !r.ok || !X) return r;
      return r.clone().json().then(function(j){
        try { if (!walk(j, X, 0)) return r; } catch(e){ return r; }
        return new Response(JSON.stringify(j), {status: 200, headers: {"Content-Type": "application/json"}});
      }).catch(function(){ return r; });
    });
  };
  rf.__real = 1; rf.__fresh = F.__fresh; rf.__mir = F.__mir; rf.__to = F.__to; window.fetch = rf;
  window.__realIx = ix;
})();

/* 🪜 12/22 사용자 「한방에 0에서 100은 좀 심한거 아니니?」 → 「반씩 나눠 들어가기」
   문제: 「50일선(또는 200일선) 위면 100% · 아래면 0%」 두 칸 규칙(코스피·닛케이·심천·항셍·H주·과창판·창업판·미 반도체)이
         선을 0.1%만 넘어도 하루에 0% → 100%(12/21 닛케이 61,409.61 vs 50일선 61,340 · 선 위 0.1% · 첫날)
   풀이(앱 화면만 · 서버 계산·파일은 그대로 · 미국 포트는 원래 「3일 확인」이 있어 안 건드림):
     선을 막 넘은 시장은 먼저 50% — 종가가 3일 연속 선 위이거나 선보다 1% 넘게 위면 100%.
     선 아래로 다시 내려가면 원래 규칙대로 0%. 원래 값은 _ease 에 남김(연구·검사용).
   맨 바깥 겹: say·bear·analog_pick·analog·home·qa·state 를 받는 순간 같은 50% 로 맞춤 → 주문서·새 돈이면·13곳 표 모두 같은 숫자. */
(function(){
  var F = window.fetch; if (!F || F.__ease) return;
  // 12/22 2차 「위아래가 또 다른말 · 시황리포트까지 다 통일」 → 앱이 받는 모든 .json(say·bear·닮은 장·홈·고객 답·두뇌·pb_today 주문서·시황 리포트 data.json …)에 같은 50% 적용
  var RX = /(^|\/)(?:market\/(say|bear)\.json|[^\/?#]+\.json)(\?|#|$)/, SKIP = /_bt|_log\.json|bear_log|errors|manifest|inbox_status|live_|flow_kr|wl_live|gex|prob\.json|products|brl_live/, NEED_RUN = 3, NEED_GAP = 1.0, HALF = 50;
  var NM = {"코스피": "kospi", "닛케이225": "nikkei", "닛케이": "nikkei", "심천성분": "shenzhen", "심천": "shenzhen", "항셍 H주": "hscei", "H주": "hscei", "항셍": "hsi", "과창판50": "star50", "과창판": "star50", "창업판": "chinext", "미국 반도체": "sox", "미 반도체": "sox", "SOX": "sox"};
  var TX = /(미국 반도체|미 반도체|항셍 H주|닛케이225|심천성분|과창판50|코스피|닛케이|심천|H주|항셍|과창판|창업판|SOX)( ?)주식 100%( · 현금 0%)?/g;
  var P = null, T = 0;
  function RM(){ try { if (window.__RM) return window.__RM; } catch(e) {} return "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/"; }   // 안쪽 겹(🚚 서버 → D15 사본)이 받아 줌
  function cm(x){ return x >= 1000 ? Math.round(x).toLocaleString("en-US") : (Math.round(x * 10) / 10).toLocaleString("en-US"); }
  function judge(m){   // 두 칸 규칙 · 지금 100% · 선 위 며칠째·몇 % 위인지
    var a = m && m.analog, k = a && a.k; if (!k || (k !== "a50" && k !== "a200") || m.key === "sp500" || m.key === "nasdaq") return null;
    if (m.cash == null || 100 - m.cash < 100) return null;
    var lk = k === "a50" ? "m50" : "m200", lv = +m[lk], c = +m.close; if (!(lv > 0) || !(c > 0) || c <= lv) return null;
    var gap = (c / lv - 1) * 100, run = 1;
    try { var L = (m.meet.lines || []).filter(function(x){ return x.k === lk; })[0], h = L && L.hist;
      if (h && h.length && Math.abs(h[h.length - 1][0] / c - 1) < 0.005){ run = 0; for (var i = h.length - 1; i >= 0 && h[i][0] > h[i][1]; i--) run++; run = Math.max(run, 1); } } catch(e) {}
    if (run >= NEED_RUN || gap >= NEED_GAP) return null;
    return {key: m.key, k: k, lk: lk, lv: lv, run: run, gap: Math.round(gap * 100) / 100, line: (k === "a50" ? "50일선" : "200일선") + "(" + cm(lv) + ")"};
  }
  function nxt(E){ return "선 위 " + E.run + "일째(" + E.gap.toFixed(1) + "% 위) · 종가가 3일 연속 선 위이거나 " + E.line + "보다 1% 넘게 위면 나머지 절반 · " + E.line + " 아래로 내려가면 현금"; }
  function easeBear(B){
    var E = {}; ((B && B.markets) || []).concat((B && B.more) || []).forEach(function(m){
      var e = judge(m); if (!e) return; E[m.key] = e;
      m._ease = {from: 100, to: HALF, run: e.run, gap: e.gap}; m.cash = 100 - HALF;
      if (m.analog){ m.analog._ease_next = m.analog.next; m.analog.stock = HALF; m.analog.cash = 100 - HALF; m.analog.next = nxt(e); }
      if (typeof m.advice === "string") m.advice = m.advice.replace(/지금 주식 \d+% · 현금 \d+%/, "지금 주식 " + HALF + "% · 현금 " + (100 - HALF) + "%").replace(/다음: .*$/, "다음: " + nxt(e));
    });
    return E;
  }
  function getE(base){
    if (!P || Date.now() - T > 120000){ T = Date.now();
      P = F.call(window, base + "bear.json?" + Math.floor(Date.now() / 120000)).then(function(r){ return r.ok ? r.json() : null; }).then(function(B){ return B ? easeBear(B) : {}; }).catch(function(){ return {}; }); }
    return P;
  }
  function txt(s, E){ return s.replace(TX, function(all, nm, sp, cash){ var e = E[NM[nm]]; return e ? nm + sp + "주식 " + HALF + "%" + (cash ? " · 현금 " + (100 - HALF) + "%" : "") : all; }); }
  function walk(o, E, d){
    if (!o || typeof o !== "object" || d > 8) return;
    if (o.key && E[o.key] && o.stock === 100){ o.stock = HALF; if (o.cash != null) o.cash = 100 - HALF; if (typeof o.next === "string") o.next = nxt(E[o.key]); }
    var kk = o.k || o.key; if (kk && E[kk] && o.to === 100 && o.from !== HALF){ o.to = HALF; o._ease = 1; }   // 주문 기록(pb_today orders.chg·last) 0→100 → 0→50
    if (o.kospi != null && o.kosdaq != null && !o.key) Object.keys(E).forEach(function(k){ if (o[k] === 100) o[k] = HALF; });   // 13곳 몫 묶음(shares · shares_log 최근)
    for (var p in o){ if (!Object.prototype.hasOwnProperty.call(o, p) || /_raw$|^_ease/.test(p)) continue;
      var v = o[p]; if (typeof v === "string"){ var t = txt(v, E); if (t !== v) o[p] = t; } else if (v && typeof v === "object") walk(v, E, d + 1); }
  }
  function easeSay(S, E){
    if (!S) return;
    Object.keys(E).forEach(function(k){ if (S.shares && S.shares[k] === 100) S.shares[k] = HALF; });
    (S.markets || []).forEach(function(m){ var e = E[NM[m.name]]; if (!e || m.share !== 100) return;
      m._ease = {from: 100, to: HALF}; m.share = HALF; m.cond = nxt(e);
      if (typeof m.line_txt === "string") m.line_txt = txt(m.line_txt, E);
      if (m.steps && m.steps.length){ m.steps = m.steps.map(function(s){ var c = {}; for (var q in s) c[q] = s[q]; c.now = false; return c; });
        m.steps.splice(m.steps.length - 1, 0, {share: HALF, cond: "선을 막 넘음 — 절반 먼저", now: true}); } });
    ["why"].forEach(function(f){ if (typeof S[f] === "string") S[f] = txt(S[f], E); });
    S._ease = Object.keys(E);
  }
  var ef = function(input, init){
    var u = typeof input === "string" ? input : (input && input.url) || "", m = RX.exec(u);
    var meth = (init && init.method) || (input && input.method) || "GET";
    if (!m || SKIP.test(u) || String(meth).toUpperCase() !== "GET") return F.apply(this, arguments);
    var kind = m[2] || "other", base = /market\/(say|bear)\.json/.test(u) ? u.replace(/market\/[a-z_]+\.json[^#]*$/, "") + "market/" : RM();
    return Promise.all([F.apply(this, arguments), getE(base)]).then(function(a){
      var r = a[0], E = a[1]; if (!r || !r.ok || !E || !Object.keys(E).length) return r;
      return r.clone().json().then(function(D){
        try {
          if (kind === "bear") easeBear(D); else if (kind === "say") easeSay(D, E);
          else {
            var SL = D && D.shares_log, keep = null;
            if (SL && typeof SL === "object"){ var ds = Object.keys(SL).sort(), last = ds[ds.length - 1]; keep = {}; ds.forEach(function(d){ if (d !== last){ keep[d] = SL[d]; delete SL[d]; } }); }
            walk(D, E, 0);
            if (keep) for (var d0 in keep) SL[d0] = keep[d0];
          }
        } catch(e){ return r; }
        return new Response(JSON.stringify(D), {status: 200, statusText: "OK", headers: {"Content-Type": "application/json; charset=utf-8"}});
      }).catch(function(){ return r; });
    });
  };
  ef.__ease = 1; ef.__real = F.__real; ef.__fresh = F.__fresh; ef.__mir = F.__mir; ef.__to = F.__to; ef.__one = F.__one; window.fetch = ef;
  window.__ease = {judge: judge, run: NEED_RUN, gap: NEED_GAP, keys: {}};
  getE(RM()).then(function(E){ try { for (var k in E) window.__ease.keys[k] = E[k]; } catch(e) {} });
})();

/* 🛟 12/17 사용자 「어플 또 다운….. 제발 안정화 좀 해줄래?」 (🧾 주문서 아래가 안 그려진 채 멈춘 화면)
   크롬(390px 휴대폰 흉내 · 느린 CPU · 7분)으로는 오류·멈춤·메모리 늘어남이 하나도 안 잡혀서, 아이폰에서만 나는 일을 ① 정확히 잡고 ② 덜 일어나게 ③ 나면 다음엔 가볍게:
   ① 블랙박스: 보는 동안 3초마다 「지금 탭·스크롤 위치·칸 수·켠 지 몇 초·마지막으로 누른 것」을 이 휴대폰에 적어 둠 · 앱을 내리면 「정상 종료」 표시
      → 다음에 열 때 표시가 없으면 = 보던 중 꺼진 것 → 오류 기록(errors.json)에 「crash」로 남김(어느 화면·어디서·무엇 누른 뒤인지)
      · 화면이 3초 넘게 얼면(손가락이 안 먹는 상태) 「hang」으로 남김
   ② 숨 고르기: 10초보다 짧게 도는 화면 고치기 타이머 30여 개는 손가락이 화면에 닿아 있거나 스크롤 중(멈춘 지 0.9초 안)·앱이 뒤에 있을 땐 그 차례를 건너뜀
      → 아이폰이 스크롤 그리기에 집중(🧾 주문서처럼 긴 칸을 내릴 때 숨 막힘 줄임) · 결과는 다음 차례에 똑같이 나옴
   ③ 안전 모드: 꺼진 적이 있으면 12시간 동안 「그림자 첫 화면(snap1216)」을 안 띄우고 안 적음(첫 화면에 같은 화면을 두 벌 그리던 것) · 저절로 풀림
   서버로 보내는 것: 익명 오류 기록(early.js ① 과 같은 길) 뿐 · 규칙·숫자 바뀜 없음 */
(function(){
  var W = window, D = document, KB = "bb1217", KS = "safe1217", T0 = Date.now(), LA = "", now = Date.now();
  function rd(k){ try { return JSON.parse(localStorage.getItem(k) || "null"); } catch(e) { return null; } }
  function wr(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }
  var robot = false; try { robot = !!navigator.webdriver || /HeadlessChrome|Playwright|puppeteer/i.test(navigator.userAgent); } catch(e) {}
  function tab(){ try { return String((typeof cur !== "undefined" && cur) || (location.hash || "#").slice(1).split("~")[0] || "home").slice(0, 12); } catch(e) { return "?"; } }
  function info(b){ return " · " + b.k + " · y" + b.y + " · h" + b.h + " · n" + b.n + " · 켠 지 " + Math.round((b.t - b.s) / 1000) + "초" + (b.a ? " · " + b.a : "") + (b.v ? " · v" + b.v : ""); }

  /* ① 지난번에 보던 중 꺼졌나 */
  var prev = rd(KB), sf = rd(KS);
  if (prev && prev.c === 0 && prev.t && now - prev.t < 6 * 3600e3 && now - prev.t > 0 && !robot){
    var bb = prev; setTimeout(function(){ if (W.chErr) chErr("crash", "보던 중 앱이 꺼짐", "", info(bb)); }, 4000);
    sf = {u: now + 12 * 3600e3, n: (sf && sf.u > now ? sf.n || 0 : 0) + 1, at: now, k: prev.k}; wr(KS, sf);
    try { localStorage.removeItem("snap1216"); } catch(e) {}
  }
  W.__safe = !!(sf && sf.u > now);
  W.__bb = {prev: prev, safe: sf};

  function beat(clean){
    try {
      var se = D.scrollingElement || D.documentElement;
      wr(KB, {t: Date.now(), s: T0, c: clean ? 1 : 0, k: tab(), y: Math.round(W.scrollY || 0), h: se ? se.scrollHeight : 0, n: D.getElementsByTagName("*").length, a: LA, v: typeof APPV !== "undefined" ? APPV : ""});
    } catch(e) {}
  }
  D.addEventListener("click", function(ev){ try { var t = ev.target && ev.target.closest ? ev.target.closest("button,a,summary,[data-go],[data-pbopen],[data-pbstep]") || ev.target : ev.target; LA = "누름 " + String((t.getAttribute && (t.getAttribute("data-pbopen") || t.getAttribute("data-pbstep") || t.getAttribute("data-go"))) || (t.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 18).replace(/[0-9]{3,}/g, "#"); } catch(e) {} }, true);
  D.addEventListener("visibilitychange", function(){ beat(D.visibilityState === "hidden"); });
  W.addEventListener("pagehide", function(){ beat(true); });
  W.addEventListener("pageshow", function(){ beat(false); });

  /* 손가락·스크롤 감지 (say.js · pb1207.js 의 __uiBusy 와 같은 기준 — 여기서 먼저 만들어 두면 둘 다 이걸 씀) */
  var BZ = W.__uiBusy || (W.__uiBusy = (function(){ var n = 0, t = 0, o = {passive: true, capture: true};
    addEventListener("touchstart", function(ev){ n = ev.touches ? ev.touches.length : 1; t = Date.now(); }, o);
    ["touchend", "touchcancel"].forEach(function(k){ addEventListener(k, function(ev){ n = ev.touches ? ev.touches.length : 0; t = Date.now(); }, o); });
    ["scroll", "wheel"].forEach(function(k){ addEventListener(k, function(){ t = Date.now(); }, o); });
    return function(){ var a = Date.now() - t; return (n > 0 && a < 8000) || a < 900; }; })());

  /* 3초 맥박 + 멈춤 감시(타이머가 3초 넘게 늦으면 = 그동안 화면이 얼었던 것) */
  var exp = Date.now() + 1000, lastHang = 0, beats = 0, visAt = Date.now();
  D.addEventListener("visibilitychange", function(){ if (!D.hidden) visAt = Date.now(); });
  (function loop(){
    var t = Date.now(), late = t - exp;
    if (late > 3000 && !D.hidden && t - visAt > late + 1500 && t - lastHang > 60000 && !robot){ lastHang = t; var b0 = {t: t, s: T0, k: tab(), y: Math.round(W.scrollY || 0), h: (D.scrollingElement || D.documentElement).scrollHeight, n: D.getElementsByTagName("*").length, a: LA, v: typeof APPV !== "undefined" ? APPV : ""};
      if (W.chErr) chErr("hang", "화면 멈춤 " + Math.round(late / 1000) + "초", "", info(b0)); }
    if (!D.hidden && ++beats % 3 === 0) beat(false);
    exp = Date.now() + 1000; setTimeout(loop, 1000);
  })();

  /* ② 숨 고르기 — 짧은 타이머는 만질 때·뒤에 있을 때 건너뜀 */
  var SI = W.setInterval;
  if (SI && !SI.__calm){
    var CI = function(f, ms){
      if (typeof f !== "function" || !(ms < 10000)) return SI.apply(W, arguments);
      var a = [].slice.call(arguments, 2);
      return SI.call(W, function(){ if (D.hidden || BZ()) return; return f.apply(W, a); }, ms);
    };
    CI.__calm = 1; W.setInterval = CI;
  }
})();

/* ⏱ 12/17 사용자 「켜면 흰 화면 20초 · 다 켜지는 데 30초」 — 크롬에선 1~4초라 폰에서 무엇이 느린지 직접 재야 함
   켤 때 첫 화면(한 문장 카드)이 뜨기까지 8초 넘으면: 틀(index.html) 받는 시간 · 서비스 워커 여부 · 새 버전 다시 열기 여부 · 가장 늦은 자료 3개(어느 서버·몇 초)를 익명 오류 기록에 「slow」로 남김 */
(function(){
  var W = window, D = document, T = Date.now(), sent = 0;
  try { if (navigator.webdriver) return; } catch(e) {}
  function host(u){ try { var a = new URL(u); return (a.hostname.indexOf("sslip") >= 0 ? "오라클" : a.hostname.indexOf("github.io") >= 0 ? "깃헙페이지" : a.hostname.indexOf("githubusercontent") >= 0 ? "깃헙원본" : a.hostname.split(".").slice(-2, -1)[0]) + ":" + a.pathname.split("/").pop().slice(0, 18); } catch(e) { return "?"; } }
  function rep(why){
    if (sent) return; sent = 1;
    try {
      var nv = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {}, el = Math.round((Date.now() - T) / 100) / 10;
      var html = nv.responseEnd ? Math.round(nv.responseEnd / 100) / 10 : -1, dcl = nv.domContentLoadedEventEnd ? Math.round(nv.domContentLoadedEventEnd / 100) / 10 : -1;
      var rs = (performance.getEntriesByType("resource") || []).filter(function(x){ return x.duration > 1500; }).sort(function(a, b){ return b.duration - a.duration; }).slice(0, 3)
        .map(function(x){ return host(x.name) + " " + Math.round(x.duration / 100) / 10 + "초"; }).join(" / ");
      var tot = html + el;
      if (W.chErr) chErr("slow", "켜기 느림 " + why, "", " · 틀 " + html + "초 · DOM " + dcl + "초 · 첫화면 +" + el + "초 · sw " + (navigator.serviceWorker && navigator.serviceWorker.controller ? "o" : "x") + (/[?&]v=/.test(location.search) ? " · 새버전재시작" : "") + (rs ? " · 늦은것 " + rs : "") + " · v" + (typeof APPV !== "undefined" ? APPV : ""));
    } catch(e) {}
  }
  var nv0 = performance.timing || {}, base = (nv0.navigationStart || T);
  (function chk(){
    var since = (Date.now() - base) / 1000;
    if (D.querySelector("#main .say-head")){ if (since > 8) rep(Math.round(since) + "초"); return; }
    if (since > 40) return rep("40초 넘음");
    setTimeout(chk, 500);
  })();
})();

/* 📮 12/17 ntfy.sh 가 12/16 밤부터 웹페이지에서 보낸 글을 전부 막음(403 blocked · 어느 사이트든) → 사용 현황·오류 기록·의견함·예측 게임·관심종목 동기화 등이 하루 넘게 안 들어갔음
   고침: 앱이 보내는 기록을 ntfy 대신 우리 오라클 서버 기록 칸(/log/<주제> · ops/chlog.py)에 직접 쌓음 — 서버는 저장만, GitHub 작업이 거기서 읽어 감(ntsrc.py)
   기록 칸이 안 되면 예전처럼 ntfy 로 보냄. 받기(GET)·내 폰 알림 시험 같은 다른 주제는 그대로 */
(function(){
  var F = window.fetch; if (!F || F.__log) return;
  var SRV = window.__MSR_SRV || "https://168-110-49-71.sslip.io/";
  var OK = {"chkchp-ch-open": 1, "chkchp-daily-5821": 1, "chkchp-ch-vote": 1, "chkchp-ch-sync": 1, "chkchp-ch-idea-x7m2q": 1, "chkchp-ch-diag-p4k9": 1, "chkchp-ch-pdzreq-k4r8": 1, "chkchp-ch-pdferr": 1, "chkchp-ch-pdfreq": 1};
  var RX = /^https:\/\/ntfy\.sh\/([A-Za-z0-9_-]*)(\?[^#]*)?$/, BAD = 0;
  var lf = function(input, init){
    var u = typeof input === "string" ? input : "", m = RX.exec(u), meth = String((init && init.method) || "GET").toUpperCase();
    if (!m || meth === "GET" || BAD > 2 || (m[1] && !OK[m[1]])) return F.apply(this, arguments);
    var self = this, args = arguments, i2 = {}; for (var k in (init || {})) i2[k] = init[k];
    return F.call(window, SRV + "log/" + m[1] + (m[2] || ""), i2).then(function(r){ if (r.ok) return r; if (r.status >= 500 || r.status === 404) BAD++; return F.apply(self, args); },
      function(){ BAD++; return F.apply(self, args); });
  };
  lf.__log = 1; lf.__mir = F.__mir; lf.__to = F.__to; lf.__srv = F.__srv; lf.__one = F.__one; lf.__real = F.__real; window.fetch = lf;
})();
