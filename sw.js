/* CH Investing — 서비스 워커: 알림 + ⑧ 빨리 뜨게 (10/10)
   · 자료(JSON·GitHub 원본): 먼저 새로 받아 보고, 3.5초 안에 안 오면 마지막으로 받아 둔 것을 보여 줌(뒤에서는 계속 받아 갱신) → 늘 최신이 원칙, 느릴 때만 마지막 것
   · 앱 파일(js·css·그림, ?v= 붙은 것): 한 번 받으면 버전이 바뀔 때까지 저장본 → 두 번째부터 바로 뜸
   · 첫 화면(index.html): 새로 받기, 끊기면 저장본
   · 10/11: 저장본을 보여 줄 땐 X-From-Cache·X-Saved-At 머리표 + 화면에 메시지 → 위쪽 「⚠ 연결이 느려 HH:MM 저장본」 띠 · 앱 파일 저장소 이름에 버전 */
var VER = "20261222h";                                  // 앱 버전과 같이 올림 → 옛 ?v= 파일 저장본은 activate 때 지움
try { importScripts("easy.js?v=4"); } catch(x) {}         // 🗣 10/28 쉬운 말 — 푸시 알림 글도 (못 불러와도 알림은 그대로)
/* 🎯 12/17 사용자 「흰 화면 20초 · 제대로 좀 고쳐라」 — 진짜 원인: 자료 저장소(ch-data-v1)가 두 달 동안 한 번도 안 비워졌음.
   자료 주소 끝엔 몇 분마다 바뀌는 숫자(?2995813)가 붙는데 저장을 「주소 전체」로 해서 같은 파일이 수천 벌씩 쌓임(파일 80개 × 날마다 수백 벌)
   → 켤 때 자료 80개마다 그 수만~수십만 벌을 처음부터 훑어 찾느라(ignoreSearch) 오래 쓴 폰일수록 느려짐(재현: 1만5천 벌만 넣어도 첫 화면 1.1초 → 7.4초) · 저장 공간도 계속 먹음
   고침: 저장 이름을 「숫자 뗀 주소」 하나로(파일마다 딱 한 벌 · 바로 찾음) · 새 저장소 v2 로 옮기고 옛 v1 은 통째로 지움 */
var DC = "ch-data-v2", PC = "ch-page2", SC = "ch-static";
function K(req){ var u = new URL(typeof req === "string" ? req : req.url); return u.origin + u.pathname; }               // ⚡ 12/17 「새로 켜면 흰 화면 20초·다 켜지는 데 30초」 — 전엔 앱 버전이 오를 때마다(하루 여러 번) 앱 파일 저장본을 통째로 지워 50여 개를 다시 받았음 → 이제 하나로 두고 바뀐 파일(?v= 다른 것)만 새로 받음
var BC = "ch-bundle";                                    // 📦 11/18 앱 조각(app.bNN.js?v=내용해시) — 내용이 같으면 주소가 같으니 앱 버전이 올라가도 안 지움(바뀐 조각만 새로 받음)
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return [DC, SC, BC, PC, "ch-lib", "ch-badge"].indexOf(k) < 0; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); })); });
// 화면에 알리기: 저장본을 보여 줌(stale) · 새 것이 옴(fresh) · 끝내 못 받음(fail) → 앱 위쪽 띠 (10/11)
function tell(id, msg){ if (!id) return; self.clients.get(id).then(function(c){ if (c) c.postMessage(msg); }).catch(function(){}); }
// 저장할 때 받은 시각을 붙여 둠 → 저장본을 보여 줄 때 「HH:MM 저장본」
function stamp(res){
  if (!res || res.type === "opaque") return Promise.resolve(res);
  var h = new Headers(res.headers); h.set("X-Saved-At", String(Date.now()));
  return res.blob().then(function(b){ return new Response(b, {status: res.status, statusText: res.statusText, headers: h}); });
}
function marked_(m){
  if (!m || m.type === "opaque") return m;
  var h = new Headers(m.headers); h.set("X-From-Cache", "1"); if (!h.get("X-Saved-At")) h.set("X-Saved-At", "0");
  return new Response(m.body, {status: m.status, statusText: m.statusText, headers: h});
}
function netFirst(req, name, wait, cid){
  return caches.open(name).then(function(c){
    var net = fetch(name === PC ? new Request(req.url, {cache: "no-cache", credentials: "same-origin"}) : req).then(function(res){ if (res && res.ok) stamp(res.clone()).then(function(r2){ return c.put(K(req), r2); }).catch(function(){}); return res; });
    var old = c.match(K(req));
    return new Promise(function(ok, no){
      var done = false, stale = false;
      var serveOld = function(m, why){ done = true; stale = true; var at = +(m.headers.get("X-Saved-At") || 0);
        tell(cid, {t: "stale", url: req.url, at: at, why: why}); ok(marked_(m)); };
      var t = setTimeout(function(){ old.then(function(m){ if (m && !done) serveOld(m, "slow"); }); }, wait);
      setTimeout(function(){ if (!done) old.then(function(m){ if (done) return; if (m) serveOld(m, "slow"); else { done = true; no(new Error("timeout")); } }); }, 10000);   // 12/17 20→10초   // 🛡 11/18 16시: 저장본도 없고 응답도 없으면 20초에 끊음(전엔 영영 대기)
      net.then(function(r){
        // 🩹 11/23 자료를 다시 올리는 사이(GitHub Pages 배포 중) 404·5xx 가 오면 저장본이 있을 땐 저장본 — 전엔 오류 응답을 그대로 줘 「못 불러왔어요」(섹터 빈 화면)
        if (!done && r && !r.ok && name === DC){ old.then(function(m){ if (done) return; clearTimeout(t); if (m) serveOld(m, "off"); else { done = true; ok(r); } }); return; }
        if (!done){ done = true; clearTimeout(t); ok(r); }
        else if (stale) tell(cid, {t: "fresh", url: req.url, ok: !!(r && r.ok)});
      }).catch(function(){ old.then(function(m){
        if (!done){ clearTimeout(t); if (m) serveOld(m, "off"); else { done = true; no(new Error("offline")); } }
        else if (stale) tell(cid, {t: "fail", url: req.url}); }); });
    });
  });
}
function cacheFirst(req, name){
  return caches.open(name).then(function(c){ return c.match(req).then(function(m){ return m || fetch(req).then(function(res){ if (res && res.ok) c.put(req, res.clone()).catch(function(){}); return res; }); }); });
}
function bundleFirst(req, nm){   // 저장본 있으면 그것, 없으면 받아 저장하고 같은 조각의 옛 주소(?v= 다른 것)는 지움
  return caches.open(nm || BC).then(function(c){ return c.match(req).then(function(m){ return m || fetch(req).then(function(res){
    if (res && res.ok) c.put(req, res.clone()).then(function(){ var p = new URL(req.url).pathname; return c.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return new URL(k.url).pathname === p && k.url !== req.url; }).map(function(k){ return c.delete(k); })); }); }).catch(function(){});
    if (res && res.ok) return res;
    return c.match(req, {ignoreSearch: true}).then(function(o){ return o || res; }); }).catch(function(e){   // 🔧 11/20 못 받으면(끊김·느린 망) 같은 조각의 다른 ?v= 저장본이라도 — 조각 하나가 통째로 빠져 「feedView is not defined」(11/20 1대 9번)
      return c.match(req, {ignoreSearch: true}).then(function(o){ if (o) return o; throw e; }); }); }); });
}
/* ⚡ 12/7 「처음 켤 때 왜 오래 걸리니」 — 앱을 열 때마다 자료 60개 남짓을 「새로 받아 보고 3.5초 기다렸다가 저장본」으로 받아서, 서버가 조금만 느려도 첫 화면이 그만큼 늦었음
   → 이번에 연 화면(창)에서 켠 뒤 처음 12초 동안은, 저장본이 충분히 새것이면(실시간 시세 3분 · 나머지 15분 안) 저장본을 바로 주고 뒤에서 새로 받아 저장
     두 번째부터(앱이 몇 초~몇 분마다 다시 부를 때)는 예전처럼 늘 새로 받기 → 켜고 길어야 2~3분 안에 모두 최신으로 바뀜 · 저장본 알림 띠는 안 띄움(곧 새것이 되니까)
 */
var SEEN = {};   // 창(clientId)마다 이미 부른 자료 경로
function ageOf(m){ return Date.now() - (+(m && m.headers.get("X-Saved-At")) || 0); }
function quickFirst(req, name, maxAge, wait, cid){
  var key = new URL(req.url); key = key.origin + key.pathname;
  var s = SEEN[cid || "_"] = SEEN[cid || "_"] || {_t0: Date.now()};
  if (Date.now() - s._t0 > 12000 && s[key]) return netFirst(req, name, wait, cid);   // 켠 뒤 12초 지나 다시 부르면 늘 새로
  var first = !s[key]; s[key] = 1;
  return caches.open(name).then(function(c){ return c.match(K(req)).then(function(m){
    if (!m || ageOf(m) > maxAge) return netFirst(req, name, wait, cid);
    if (first) fetch(req).then(function(res){ if (res && res.ok) return stamp(res.clone()).then(function(r2){ return c.put(K(req), r2); }); }).catch(function(){});   // 뒤에서 새로(경로마다 한 번)
    return m;
  }); }).catch(function(){ return netFirst(req, name, wait, cid); });
}
self.addEventListener("fetch", function(e){
  var r = e.request; if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.hostname === "ntfy.sh" || /version\.txt$/.test(u.pathname) || /\.pdf$/.test(u.pathname)) return;
  var same = u.origin === self.location.origin;
  // 🩹 12/7 「자료 멈춤」 공지(notice.js · 11/24 GitHub 막힘용)는 끝 — 11/27부터 오라클 서버로 정상. 폰에 남은 옛 첫 화면이 불러도 빈 파일을 줌(공지 안 뜸)
  if (same && /\/notice\.js$/.test(u.pathname)) { e.respondWith(new Response("/* 공지 끝 (12/7) */", {headers: {"Content-Type": "application/javascript"}})); return; }
  // 11/02: 새 버전으로 다시 열 때(주소에 ?v=)는 느려도 새 화면을 기다림 — 4초 만에 옛 화면을 내줘서 고친 것이 폰에 안 들어가던 것
  if (r.mode === "navigate") {
    /* ⚡ 12/17 사용자 「똑같다… 켜면 흰 화면 20초」 — 첫 화면 틀(index.html)을 인터넷에서 받아 올 때까지 흰 화면이었음(망이 느리면 길게).
       → 평소엔 저장해 둔 틀을 바로 띄우고 새 틀은 뒤에서 받아 저장(다음에 열 때 적용) · 새 버전 다시 열기(?v=)만 인터넷 먼저(최대 5초) */
    if (/[?&]v=/.test(u.search)) { e.respondWith(netFirst(r, PC, 5000)); return; }
    e.respondWith(caches.open(PC).then(function(c){ return c.match(K(r)).then(function(m){
      var net = fetch(new Request(r.url, {cache: "no-cache", credentials: "same-origin"})).then(function(res){ if (res && res.ok) stamp(res.clone()).then(function(r2){ return c.put(K(r), r2); }).catch(function(){}); return res; });
      if (m){ e.waitUntil(net.catch(function(){})); return m; }
      return netFirst(r, PC, 5000);
    }); }).catch(function(){ return fetch(r); }));
    return;
  }   // ⚡ 12/17 새 버전 다시 열 때 흰 화면으로 최대 20초 기다리던 것 → 5초(넘으면 저장본 화면 + 아래 「새 버전」 띠) · 평소 4→3초   // 🩹 12/7 첫 화면 틀 저장본 바로 띄우기는 되돌림 — 고친 앱이 폰에 늦게 들어갔음(옛 경보 띠가 계속 뜸)
  // 10/19: 자료(JSON)는 브라우저 HTTP 캐시(GitHub Pages 10분)를 건너뛰고 늘 서버에 확인 — 장중 10분마다 바뀌는 파일이 옛것으로 보이던 문제
  if (u.hostname === "raw.githubusercontent.com" || /\.sslip\.io$/.test(u.hostname) || (same && /\.json$/.test(u.pathname))) { e.respondWith(quickFirst(new Request(r, {cache: "no-cache"}), DC, /live|_now|ticks/.test(u.pathname) ? 180e3 : 900e3, 3500, e.clientId)); return; }
  if (/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u.hostname)) { e.respondWith(cacheFirst(r, "ch-lib")); return; }   // 주소에 버전이 박힌 외부 도구 — 앱 버전과 무관
  if (same && /\/app\.b\d+\.js$/.test(u.pathname) && u.search) { e.respondWith(bundleFirst(r)); return; }
  if (same && /\.(js|css|png|webmanifest)$/.test(u.pathname) && u.search) { e.respondWith(bundleFirst(r, SC)); return; }   // 12/17 같은 파일 옛 ?v= 저장본은 새 것 받을 때 지움
});
/* 📛 10/31 C2 앱 아이콘 숫자 배지 — 알림이 올 때마다 +1 (앱을 열어 홈을 보면 0으로). 숫자는 ch-badge 저장소에 */
function badgeN(){ return caches.open("ch-badge").then(function(c){ return c.match("n").then(function(m){ return m ? m.text() : "0"; }); }).then(function(t){ return +t || 0; }).catch(function(){ return 0; }); }
function badgeSet(n){ return caches.open("ch-badge").then(function(c){ return c.put("n", new Response(String(n))); }).catch(function(){}).then(function(){
  try { if (self.navigator && self.navigator.setAppBadge) return n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge(); } catch(x) {} }).catch(function(){}); }
self.addEventListener("push", function(e){
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch(x) { d = {body: e.data ? e.data.text() : ""}; }
  var ez = self.easyText || function(v){ return v; };
  e.waitUntil(Promise.all([
    self.registration.showNotification(ez(d.title || "CH Investing"), {
      body: ez(d.body || ""), icon: "icon.png?v=2", badge: "icon.png?v=2", tag: d.tag || undefined, renotify: !!d.tag,
      data: {url: d.url || "./"}
    }),
    badgeN().then(function(n){ return badgeSet(Math.min(99, n + 1)); })
  ]));
});
self.addEventListener("message", function(e){ if (e.data && e.data.t === "badge") e.waitUntil(badgeSet(+e.data.n || 0)); });
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then(function(cs){
    for (var i = 0; i < cs.length; i++){ if ("focus" in cs[i]){ cs[i].navigate(url).catch(function(){}); return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
