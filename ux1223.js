/* ⚡🔍 12/23 A12/23-1 「누르는 순간 찾아짐」 — 사용자 「네 추천대로 진행」
   전: 🔍 를 열 때마다 opdata/idx.json(2만7천 종목 · 3MB · 압축 0.8MB)을 새로 받아 2만7천 줄을 모두 다듬어야(norm) 결과가 나옴
       → 폰 흉내(CPU 4배 느림)에서 받기 빼고도 약 1.1초 + 휴대폰 망에서 0.8MB · 앱을 다시 켜면 처음부터.
   후: ① 한 번 다듬은 목록을 이 폰 저장소(IndexedDB · opidx1223)에 날짜와 함께 넣어 둠 → 다음부터는 받지도 다듬지도 않고 바로 꺼냄
       ② 첫 화면이 다 뜬 뒤 쉬는 틈(약 6초 뒤)에 미리 꺼내 둠 → 🔍 를 누르는 순간 이미 준비됨
       ③ 저장한 지 20시간이 넘으면: 일단 저장본으로 바로 쓰고, 뒤에서 새 목록을 받아 조금씩(멈춤 없이) 다듬은 뒤 바꿔 끼움(신규 상장·이름 바뀜 대비)
       ④ 저장소가 없거나 막히면(사생활 모드·사파리가 지움) 예전과 똑같이 받아서 씀
   검색 점수·결과는 예전과 같음(같은 다듬기 · 같은 opSearch).
   끄기: 콘솔 localStorage.setItem("opidx_off","1") (그 폰만) · 완전히: index.html 📦list 에서 ux1223.js 줄 빼고 python3 tools/bundle.py */
(function(){
  if (typeof window.opLoadIdx !== "function" || typeof norm !== "function") return;
  try { if (localStorage.getItem("opidx_off") === "1") return; } catch(z) {}
  var DBN = "opidx1223", STN = "k", KEY = "idx", FMT = 1, TTL = 20 * 3600e3;
  var orig = window.opLoadIdx, P = null, refreshing = false;
  function idb(){
    return new Promise(function(ok, no){
      try {
        var q = indexedDB.open(DBN, 1);
        q.onupgradeneeded = function(){ try { q.result.createObjectStore(STN); } catch(z) {} };
        q.onsuccess = function(){ ok(q.result); };
        q.onerror = q.onblocked = function(){ no(q.error || new Error("idb")); };
      } catch(e) { no(e); }
    });
  }
  function get(){ return idb().then(function(db){ return new Promise(function(ok, no){
    try { var t = db.transaction(STN, "readonly"), r = t.objectStore(STN).get(KEY);
      r.onsuccess = function(){ ok(r.result || null); db.close(); }; r.onerror = function(){ no(r.error); db.close(); }; } catch(e) { no(e); } }); }); }
  function put(v){ return idb().then(function(db){ return new Promise(function(ok){
    try { var t = db.transaction(STN, "readwrite"); t.objectStore(STN).put(v, KEY);
      t.oncomplete = function(){ ok(true); db.close(); }; t.onerror = t.onabort = function(){ ok(false); db.close(); }; } catch(e) { ok(false); } }); }).catch(function(){ return false; }); }
  // 예전 opLoadIdx 와 같은 다듬기 (index.html 「function opLoadIdx」 와 똑같이 맞출 것)
  function proc(r){ return {sym:r[0], name:r[1], mkt:r[2], built:r[4], etf:r[5] === "E", tier:r[6] || 0, key:norm(r[0] + " " + r[1] + " " + r[3]), n1:norm(r[1]), s1:norm(r[0]), alts:r[3].split(" ").map(norm),
    altRaw: r[3].split(" ").filter(function(w){ return /[가-힣]{2,}/.test(w); })}; }
  var SEP = "\u0001";
  function pack(L){ return JSON.stringify(L.map(function(r){ return [r.sym, r.name, r.mkt, r.built, r.etf ? 1 : 0, r.tier, r.key, r.n1, r.s1, r.alts.join(SEP), r.altRaw.join(SEP)]; })); }
  function unpack(s){ return JSON.parse(s).map(function(a){ return {sym:a[0], name:a[1], mkt:a[2], built:a[3], etf:!!a[4], tier:a[5], key:a[6], n1:a[7], s1:a[8],
    alts: a[9] ? a[9].split(SEP) : [""], altRaw: a[10] ? a[10].split(SEP) : []}; }); }
  function save(L){ var s; try { s = pack(L); } catch(e) { return; } put({f: FMT, t: Date.now(), n: L.length, s: s}); }
  function swap(L){ OPIDX = L; try { PHON = null; OP_CHO = null; } catch(z) {} window.__opidxAt = Date.now(); }
  // 멈춤 없이 조금씩 다듬기 (뒤에서 새로 받을 때만)
  function procSlow(x){ return new Promise(function(ok){ var out = new Array(x.length), i = 0;
    (function step(){ var end = Math.min(x.length, i + 1500); for (; i < end; i++) out[i] = proc(x[i]); if (i < x.length) setTimeout(step, 16); else ok(out); })(); }); }
  function refresh(){
    if (refreshing) return; refreshing = true;
    getJSON(OPD + "idx.json", {ttl: 0}).then(function(x){ if (!Array.isArray(x) || x.length < 1000) throw 0; return procSlow(x); })
      .then(function(L){ swap(L); window.__opidxSrc = "새로 받음(뒤에서)"; save(L); })
      .catch(function(){}).then(function(){ refreshing = false; });
  }
  window.opLoadIdx = function(){
    if (OPIDX) return Promise.resolve(OPIDX);
    if (P) return P;
    var t0 = performance.now();
    P = get().catch(function(){ return null; }).then(function(rec){
      if (!OPIDX && rec && rec.f === FMT && rec.s && rec.n > 1000){
        try { swap(unpack(rec.s)); window.__opidxSrc = "폰 저장본 " + new Date(rec.t).toLocaleString("ko-KR"); } catch(e) { OPIDX = null; }
        if (OPIDX){ window.__opidxMs = Math.round(performance.now() - t0);
          if (Date.now() - rec.t > TTL) setTimeout(refresh, 8000);
          return OPIDX; }
      }
      if (OPIDX) return OPIDX;
      return orig().then(function(L){ window.__opidxSrc = "새로 받음"; window.__opidxMs = Math.round(performance.now() - t0); window.__opidxAt = Date.now();
        setTimeout(function(){ save(L); }, 1500); return L; });
    });
    P.then(null, function(){ P = null; });   // 실패하면 다음에 다시
    return P;
  };
  // 첫 화면이 다 뜬 뒤 쉬는 틈에 미리 — 🔍 누르는 순간 준비돼 있게
  function warm(){
    try { var c = navigator.connection; if (c && c.saveData) return; } catch(z) {}
    var go = function(){ if (!OPIDX) window.opLoadIdx().catch(function(){}); };
    if (window.requestIdleCallback) requestIdleCallback(go, {timeout: 4000}); else go();
  }
  if (document.readyState === "complete") setTimeout(warm, 6000);
  else window.addEventListener("load", function(){ setTimeout(warm, 6000); });
})();
