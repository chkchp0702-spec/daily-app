/* 🔒 12/21 A12/21-2 「잠금 화면 = 오늘의 주문서」 (사용자 12/21 「진행해」)
   ⚙️ 보기 설정 맨 아래 「🔒 잠금 화면」 → 아래에서 올라오는 창: 오늘 그림 미리보기(다 보이게 / 가린 판) · 주소 복사 · 아이폰 단축어 자동화 3단계 안내.
   그림은 서버(GitHub Actions lock.yml · lockshot.py)가 평일 KST 08:20 · 16:15 에 만듦 → archive/lock/{full.jpg, quiet.jpg, band.png, lock.json}
   앱은 그림을 만들지 않음 — 미리보기·안내만. 새 판정 없음 · 매수·매도 권유 아님.
   끄기: index.html 📦list 에서 이 줄 빼고 python3 tools/bundle.py (그림 만들기는 .github/workflows/lock.yml schedule 지우기) */
(function(){
  var D = document, RAW = "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/archive/lock/";
  var KIND = {full: {f: "full.jpg", t: "다 보이게"}, quiet: {f: "quiet.jpg", t: "가린 판 · 고객 앞"}, band: {f: "band.png", t: "띠만 · 내 사진 위에"}};
  var cur = "full", META = null;
  function e(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function md(s){ var m = /\d{4}-(\d\d)-(\d\d)(?: (\d\d:\d\d))?/.exec(String(s || "")); return m ? (+m[1]) + "/" + (+m[2]) + (m[3] ? " " + m[3] : "") : ""; }
  function bust(){ return Math.floor(Date.now() / 300000); }
  function meta(){
    return fetch("archive/lock/lock.json?" + bust()).then(function(r){ if (!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
  }
  function steps(){
    var band = cur === "band";
    return '<ol class="lk-st">' +
      '<li><b>단축어</b> 앱 › 아래 <b>자동화</b> › ＋ › <b>특정 시간</b> → <b>08:30</b> · 반복 <b>매주 월~금</b> → <b>즉시 실행</b> 고르고 다음</li>' +
      (band
        ? '<li><b>새로운 빈 단축어</b> → 동작 <b>사진 찾기</b>(앨범 = 미리 만든 「잠금 배경」 · 개수 제한 1) → <b>URL</b>(위 주소 붙여넣기) → <b>URL의 콘텐츠 가져오기</b> → <b>이미지 오버레이</b>(아래 = 사진 · 위치 가운데 · 편집기 표시 끔)</li>' +
          '<li>동작 <b>배경화면 설정</b> → <b>잠금 화면</b>만 · <b>미리보기 표시</b> 끔. 사진은 세로 화면 크기(1179×2556 근처)일 때 띠 크기가 맞아요</li>'
        : '<li><b>새로운 빈 단축어</b> → 동작 <b>URL</b> 추가 → 위 주소 붙여넣기 → 동작 <b>URL의 콘텐츠 가져오기</b> 추가</li>' +
          '<li>동작 <b>배경화면 설정</b> 추가 → <b>잠금 화면</b>만 고르고 <b>미리보기 표시</b> 끄기 → 완료</li>') +
      '<li>같은 자동화를 <b>16:25</b> 로 하나 더(한국 장 마감 판정). 끄고 싶으면 자동화만 끄면 돼요</li></ol>';
  }
  function render(sh){
    var K = KIND[cur], url = RAW + K.f, b = sh.querySelector(".lk-root"); if (!b) return;
    var m = META, info = m ? ("그림 만든 때 " + md(m.at) + " · " + (m.asof ? md(m.asof) + " 종가 판정" : "판정 날짜 없음") + (m.stale ? " · ⚠️ 자료가 묵어서 「앱 열어 확인」 그림" : "")) : "그림 정보를 아직 못 받았어요(처음엔 평일 08:20·16:15 에 생겨요)";
    b.innerHTML =
      '<p class="lk-lead">폰을 켜면 앱을 안 열어도 <b>오늘의 주문서</b>가 잠금 화면 가운데에 보여요. 그림은 평일 <b>08:20 · 16:15</b> 에 새로 만들어지고, 아이폰 <b>단축어 자동화</b>가 받아서 배경화면으로 바꿔요.</p>' +
      '<div class="lk-seg" role="tablist">' + Object.keys(KIND).map(function(k){ return '<button type="button" data-lk="' + k + '" class="' + (k === cur ? "on" : "") + '">' + e(KIND[k].t) + '</button>'; }).join("") + '</div>' +
      '<div class="lk-pv' + (cur === "band" ? " band" : "") + '"><img alt="잠금 화면 그림 미리보기 — ' + e(K.t) + '" src="archive/lock/' + K.f + '?' + bust() + '" onerror="this.parentNode.classList.add(\'none\')"><span>아직 그림이 없어요</span></div>' +
      '<p class="lk-i">' + e(info) + '</p>' +
      (m && m[cur === "quiet" ? "quiet" : "full"] ? '<p class="lk-i">그림 글: ' + e(m[cur === "quiet" ? "quiet" : "full"].join(" / ")) + '</p>' : "") +
      '<div class="lk-u"><code>' + e(url) + '</code><button type="button" class="lk-cp">📋 주소 복사</button></div>' +
      steps() +
      '<p class="lk-n">· 그림 안 「만듦」 시각이 오래됐으면 앱에서 확인하세요(자료를 못 받은 날은 「⚠️ 어제 판정 · 앱 열어 확인」으로 바뀜)<br>· 고객 앞에서 폰을 자주 켜면 <b>가린 판</b>(바뀐 곳 수만)을 쓰세요<br>· 배경화면 설정 동작은 iOS 16 이상 · 참고용, 매수·매도 권유 아님</p>';
  }
  function open(){
    try { if (window.navPush) navPush({t: "go", key: window.cur, id: window.curDate}); } catch(x) {}
    if (window.closeSheet) closeSheet();
    var old = D.getElementById("uiset"); if (old) old.remove();
    var sh = D.createElement("div"); sh.id = "sheet";
    sh.innerHTML = '<div class="sh-top"><button aria-label="닫기" class="sh-x" onclick="goBack()">✕</button><b>🔒 잠금 화면에 오늘의 주문서</b></div><div class="sh-body"><div class="lk-root no-clp"></div></div>';
    D.body.appendChild(sh); D.body.classList.add("sheet-open"); try { updBack(); } catch(x) {}
    render(sh);
    meta().then(function(m){ META = m; if (sh.isConnected) render(sh); });
    sh.addEventListener("click", function(ev){
      var s = ev.target.closest("[data-lk]"); if (s){ cur = s.getAttribute("data-lk"); render(sh); return; }
      var c = ev.target.closest(".lk-cp"); if (!c) return;
      var u = RAW + KIND[cur].f, done = function(){ c.textContent = "✓ 복사됨"; setTimeout(function(){ c.textContent = "📋 주소 복사"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function(){ window.prompt("주소를 길게 눌러 복사하세요", u); });
      else window.prompt("주소를 길게 눌러 복사하세요", u);
    });
  }
  window.__lockOpen = open;
  /* ⚙️ 보기 설정 창(up10.js #uiset)이 생길 때마다 아래 단추 줄에 하나 붙임 */
  function deco(){
    var g = D.querySelector("#uiset .us-go"); if (!g || g.querySelector(".lk-btn")) return;
    var b = D.createElement("button"); b.type = "button"; b.className = "lk-btn"; b.textContent = "🔒 잠금 화면";
    b.onclick = function(ev){ ev.stopPropagation(); open(); };
    g.insertBefore(b, g.firstChild);
  }
  new MutationObserver(function(ms){ for (var i = 0; i < ms.length; i++) if (ms[i].addedNodes.length){ deco(); return; } }).observe(D.body || D.documentElement, {childList: true});
  var st = D.createElement("style");
  st.textContent =
    ".lk-root{padding:4px 2px 24px;font-size:14px;line-height:1.55;color:var(--text)}" +
    ".lk-lead{margin:0 0 12px}" +
    ".lk-seg{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}.lk-seg button{flex:1 1 auto;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:999px;padding:7px 10px;font-size:13px;cursor:pointer}" +
    ".lk-seg button.on{background:var(--text);color:var(--bg,#0b0f17);font-weight:700}" +
    ".lk-pv{position:relative;width:62%;max-width:240px;margin:4px auto 8px;aspect-ratio:1179/2556;border-radius:22px;overflow:hidden;border:1px solid var(--line);background:#06080d}" +
    ".lk-pv.band{background:linear-gradient(160deg,#7a8fa6,#c9b59a 55%,#6d7f6a)}" +
    ".lk-pv img{width:100%;height:100%;object-fit:cover;display:block}.lk-pv span{display:none}" +
    ".lk-pv.none img{display:none}.lk-pv.none span{display:flex;position:absolute;inset:0;align-items:center;justify-content:center;color:#9aa3b6;font-size:13px}" +
    ".lk-i{margin:2px 0;font-size:12.5px;color:var(--sub,#9aa3b6);text-align:center}" +
    ".lk-u{display:flex;gap:6px;align-items:center;margin:12px 0 4px}.lk-u code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}" +
    ".lk-u button,.lk-btn{border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:10px;padding:8px 10px;font-size:13px;white-space:nowrap;cursor:pointer}" +
    ".lk-st{margin:12px 0 8px;padding-left:20px}.lk-st li{margin:0 0 8px}" +
    ".lk-n{margin:8px 0 0;font-size:12.5px;color:var(--sub,#9aa3b6)}";
  (D.head || D.documentElement).appendChild(st);
})();
