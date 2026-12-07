/* 🩹 12/7 공지 끝 — 11/27부터 자료는 오라클 서버로 정상. 사용자 「계속 그래」 → 공지를 끔(아래 옛 코드는 기록용 · 실행 안 함) */
(function(){ try { var b = document.getElementById("ntc-bar"), p = document.getElementById("ntc-pop"); if (b) b.remove(); if (p) p.remove(); } catch(x) {} })();
/*
/* 📢 11/25 안내 공지 — 사용자 「어플 처음에 안내 공지를 띄우자」
   계산 저장소(market-strategy-report)가 11/24 저녁부터 GitHub 에 막힘 → 11/27 부터 오라클 서버로 옮겨 정상 계산. 서버 자료가 36시간 넘게 묵을 때만 공지.
   하는 일: 앱을 열 때(탭/창 하나에 한 번) 가운데 안내 창 + 닫은 뒤에도 맨 위에 얇은 띠 한 줄.
   저절로 사라짐: 막힌 저장소의 자료(raw)를 다시 읽을 수 있으면 = 풀린 것 → 창·띠 모두 안 띄움.
   끄기: index.html 에서 notice.js 줄을 빼면 끝 (정상화되면 뺄 것) * /
(function(){
  var D = document;
  var MSG_T = "📢 안내";
  var MSG_B = "현재 자료 서버(GitHub) 문제로 <b>시황·두뇌·계기판·포트 등 분석 자료가 한동안 새로 나오지 않고</b> 있음.<br><br>" +
              "이용에 착오 없으시길 바람.<br><br>" +
              "<b>이 공지가 사라지면 해결된 것</b>으로 보시면 됨.";
  var PROBE = "https://raw.githubusercontent.com/chkchp0702-spec/market-strategy-report/main/market/kick.json?";

  function ss(k, v){ try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch(x){ return null; } }

  function bar(){
    if (D.getElementById("ntc-bar")) return;
    var b = D.createElement("div");
    b.id = "ntc-bar";
    b.style.cssText = "position:sticky;top:0;z-index:9998;background:#fff4d6;color:#6b4a00;border-bottom:1px solid #f0d58a;font-size:13px;line-height:1.4;padding:calc(env(safe-area-inset-top,0px) + 7px) 12px 7px;text-align:center;cursor:pointer";
    b.innerHTML = "⚠ 분석 자료가 <b>잠시 멈춤</b> (자료 서버 문제) · 눌러서 보기";
    b.onclick = pop;
    D.body.insertBefore(b, D.body.firstChild);
  }

  function pop(){
    if (D.getElementById("ntc-pop")) return;
    var w = D.createElement("div");
    w.id = "ntc-pop";
    w.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px";
    w.innerHTML = '<div style="background:#fff;color:#222;max-width:360px;width:100%;border-radius:16px;padding:22px 20px 16px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:15px;line-height:1.6">' +
      '<div style="font-size:18px;font-weight:700;margin-bottom:10px">' + MSG_T + '</div>' +
      '<div>' + MSG_B + '</div>' +
      '<button id="ntc-ok" style="margin-top:16px;width:100%;padding:12px;border:0;border-radius:10px;background:#2b6cff;color:#fff;font-size:16px;font-weight:600">확인</button></div>';
    D.body.appendChild(w);
    function close(){ ss("ntc1125", "1"); if (w.parentNode) w.parentNode.removeChild(w); }
    D.getElementById("ntc-ok").onclick = close;
    w.addEventListener("click", function(ev){ if (ev.target === w) close(); });
  }

  /* 🩹 12/7 띠가 한 번 뜨면 계속 남던 것 → 30초마다 다시 확인해 자료가 새것이면 띠·창을 바로 치움 * /
  var RT = 0;
  function clear(){ var b = D.getElementById("ntc-bar"), p = D.getElementById("ntc-pop"); if (b) b.remove(); if (p) p.remove(); clearInterval(RT); RT = 0; }
  function recheck(){
    fetch(COPY + Date.now(), {cache: "no-store"}).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){ if (fresh(j && j.at)) clear(); }).catch(function(){});
    fetch(SRVP + Date.now(), {cache: "no-store"}).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(j){ if (fresh(j && j.at)) clear(); }).catch(function(){});
  }
  function show(){ bar(); if (ss("ntc1125") !== "1") pop(); if (!RT) RT = setInterval(recheck, 30000); setTimeout(recheck, 3000); }

  /* 🩹 11/27 정상화 — 자료는 이제 오라클 서버에서 새로 나옴(시황·두뇌·계기판·포트).
     서버 계기판(market/bear.json)의 계산 시각이 36시간 안이면 「정상」으로 보고 공지를 안 띄움.
     서버도 못 읽거나 36시간 넘게 묵었을 때만 띄움. * /
  var SRVP = "https://168-110-49-71.sslip.io/market/bear.json?";
  function fresh(at){
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(at || ""); if (!m) return false;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]);   /* KST → UTC * /
    return (Date.now() - t) < 36 * 3600 * 1000;
  }
  /* 🔧 11/30 서버(sslip.io)에 직접 못 닿는 곳(회사망·느린 통신 8초 넘김)에서도 앱은 같은 주소의 사본(archive/m — 10~20분마다 받아 둠)으로 새 자료를 보여 주는데
     공지만 「자료 멈춤」이라고 뜨던 것 → 서버를 못 읽으면 앱 사본의 계산 시각을 한 번 더 보고, 그것도 36시간 넘게 묵었거나 못 읽을 때만 띄움 * /
  var COPY = "archive/mb/market/bear.json?";   // 🩹 12/7 옛 사본(archive/m · 11/25 꺼 둠)을 보던 것 → 서버에서 몇 분마다 받아 두는 사본(archive/mb)으로 — 서버가 잠깐 느릴 때 「자료 멈춤」이 잘못 뜨던 것
  function copyCheck(){
    fetch(COPY + Math.floor(Date.now() / 300000), {cache: "no-store"}).then(function(r){
      if (!r.ok) throw 0; return r.json();
    }).then(function(j){ if (!fresh(j && j.at)) show(); }).catch(function(){ show(); });
  }
  function go(){
    var done = false;
    var t = setTimeout(function(){ if (!done){ done = true; copyCheck(); } }, 8000);
    fetch(SRVP + Math.floor(Date.now() / 300000), {cache: "no-store"}).then(function(r){
      if (!r.ok) throw 0;
      return r.json();   // 🩹 12/7 저장본으로 왔어도 계산 시각(at)이 36시간 안이면 멈춤이 아님
    }).then(function(j){
      if (done) return; done = true; clearTimeout(t);
      if (!fresh(j && j.at)) copyCheck();
    }).catch(function(){ if (!done){ done = true; clearTimeout(t); copyCheck(); } });
  }

  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", go); else go();
})();

*/
