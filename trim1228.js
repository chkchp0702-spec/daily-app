/* ✂️ trim1228.js — 12/28 「비우는 작업」 (사용자: 편의성·가독성 극대화 · 안 보는 건 지우자 → 고른 것 「없애거나 네 생각대로」)
   근거: archive/x/usage_pub.json 12/8~12/28 (열림 463 · 누를 수 있는 것 760가지 중 544가지가 3번 이하)
   원본에서 걷어낸 것(각 파일에 「✂️ 12/28 비우기」 주석):
     · 화면: 📊 성적표(#score) · 🎲 오를 확률(#prob — 신호 한눈에 안에 요약 있음) · 🩻 포트 진단(#diag) · 📏 40주선 백테스트 입구
       → nav2.js(탭) · ux1112b.js(연구실·보내기 목록) · gsearch.js(메뉴 찾기) · ux1116.js(신호 한눈에 「전체 보기」)
     · 🌐 시황: 🪞 어제 한 말→결과(pb1207) · 🗓️ 이번 주 숫자 복기(plus2) · 📊 전략 대시보드(views) · 아침 30초 4/5 성향별 할 일 + 조언 성적표 + 반론(ux1119 → 카드 4장)
     · 🧲 수급: 같이 산 종목 · 하루도 안 쉬고 · 먼저 알고 보세요 뺌, 집중 매수 순위 10 → 5줄(flow)
     · 🎯 ELS: 👯 같은 기초자산 형제(ux1207)
   이 파일이 하는 것:
     ① 옛 주소·알림·앱 안 링크(#score·#prob·#diag)는 가까운 화면으로 보냄 — 죽은 링크 없게
     ② 💼 포트: 「오늘의 결론」 + 성적(요약·그래프·시장 비교) + 🎛 설계기만. 나머지 칸과 그 바로가기 칩은 안 그림(계산·기록은 그대로)
   되돌리기: 브랜치 backup-before-trim-1228 · 이 파일만 끄려면 📦list 에서 trim1228.js 줄 빼고 python3 tools/bundle.py */
(function(){
  var MAP = {score: "port", prob: "sigall", diag: "prop"};
  var g0 = window.go;
  if (typeof g0 === "function" && !g0.__trim){
    var g1 = function(key, id){ if (MAP[key]){ key = MAP[key]; id = undefined; } return g0.call(this, key, id); };
    g1.__trim = 1; window.go = g1;
  }
  function fix(){ try { var k = window.curKey ? window.curKey() : window.cur; if (MAP[k] && typeof window.go === "function") window.go(MAP[k]); } catch(e) {} }
  if (document.readyState === "complete") setTimeout(fix, 0); else window.addEventListener("load", function(){ setTimeout(fix, 0); });
  var GONE = ["povoice", "poconc", "potl", "poviews", "popeers", "poct", "podt", "ldsec", "xrsec", "drsec", "potm"];
  var css = GONE.map(function(i){ return "#" + i + ",.fold-jump [data-j=" + i + "]"; }).join(",") +
    ",.trim-x,#pobody .po-inf,#pobody .po-vw,#pobody #potl + .sec,#pobody .fold-jump [data-ldj]{display:none!important}";
  var st = document.createElement("style"); st.id = "trim1228"; st.textContent = css; document.head.appendChild(st);
})();
