/* 🌤 12/3 이번 주 방향 — 🏁 선까지 경주의 13곳 줄마다 바로 밑 한 줄 (사용자 16:25 「띄워」 · 16:53 「다른 시장 애들 건 못 줘?」)
   근거(오라클 검증 · 미리 정한 기준: 켜진 날 30↑ · 5일 뒤 오른 비율 켜짐−꺼짐 ≥ +8%p 를 2014 앞·뒤 둘 다):
     · k1203_alike2 B — 코스피·코스닥 「급등 후 급락」 날만: S&P500 5일 +2%↑ (55 vs 47 · 68 vs 49) · 미 반도체 5일 +4%↑ (54 vs 46 · 59 vs 50) ✅
     · k1203_week13 — 15개 지수를 「지금 꼴」(급등 후 급락·하락장·조정·고점 근처)별로 합쳐 6칸 채점 → 통과 0
       (13곳을 합치면 위 두 칸도 약함 = 한국에서만 통과) → 다른 시장은 「검증된 신호 없음」 + 그 꼴의 평소 5일 뒤 오른 비율만
   자료: archive/x/live_ix.json 의 week (live.yml 10분마다 ix_real.py) · 주식 몫 규칙은 안 바꿈 · 앞날 보장 아님
   끄기: index.html 에서 weekdir.js 줄 빼기 */
(function(){
  var W = null, busy = false;
  var RG = {A: "급등 뒤 급락", B: "하락장", C: "조정", D: "고점 근처"};
  var BASE = {A: "48~54%", B: "50~52%", C: "53%", D: "56%"};   // k1203_week13 꼴별 평소 5일 뒤 오른 비율(2014 앞~뒤)
  function load(){
    fetch("archive/x/live_ix.json?t=" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ W = j && j.week; paint(); }).catch(function(){});
  }
  function sg(v){ return __sg(v, 1, "-") + "%"; }
  function line(k){
    if (!W) return "";
    var mk = (W.mk || {})[k], kr = (k === "kospi" || k === "kosdaq") && W[k] && W[k].alike;
    if (kr){
      var on = [];
      if (W.d2) on.push("S&P500 5일 " + sg(W.sp.chg5));
      if (W.d5) on.push("미 반도체 5일 " + sg(W.sox.chg5));
      return on.length
        ? '<span class="wk-l up"><b>🌤 이번 주 위쪽 우세</b><small>' + on.join(" · ") + ' → 비슷한 자리(크게 오른 뒤 급하게 빠진 장)에서 닷새 뒤 오른 날 100번 중 ' + (W.d2 ? "55~68" : "54~59") + '번 · 평소 46~50번</small><em>한국에서만 검증 통과한 신호</em></span>'
        : '<span class="wk-l"><b>⛅ 이번 주 신호 없음</b><small>S&P500 5일 ' + sg(W.sp.chg5) + ' · 미 반도체 5일 ' + sg(W.sox.chg5) + ' — 반반 쪽</small></span>';
    }
    if (!mk || !RG[mk.rg]) return "";
    return "";   // 🧊 12/24 냉정 분석 13차 — 「검증된 신호 없음」 줄이 13줄 중 11줄(화면 2장) → 신호가 켜진 시장에만 붙임 · 꺼진 시장 설명은 📄 시장 한 장(mkt1224.js)에 쉬운 말로
  }
  function paint(){
    if (!W || busy) return; busy = true;
    try {
      var b = document.querySelectorAll(".ezr-r[data-ezrace]");
      for (var i = 0; i < b.length; i++){
        var k = b[i].getAttribute("data-ezrace"), n = b[i].nextElementSibling, h = line(k);
        if (n && n.classList && n.classList.contains("wk-l")) { if (n.getAttribute("data-h") === h) continue; n.parentNode.removeChild(n); }
        if (!h) continue;
        var d = document.createElement("div"); d.innerHTML = h; var el = d.firstChild; el.setAttribute("data-h", h);
        b[i].parentNode.insertBefore(el, b[i].nextSibling);
      }
    } catch(_) {}
    busy = false;
  }
  var css = document.createElement("style");
  css.textContent = '.wk-l{display:block;margin:-2px 0 8px 0;padding:6px 10px;border-radius:10px;background:var(--panel2,rgba(127,127,127,.08));color:var(--text,inherit);font-size:13px;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}' +
    '.wk-l b{display:block;font-size:13.5px;color:var(--text,inherit)}.wk-l.up b{color:#16a34a}.wk-l small{display:block;color:var(--sub,inherit);font-size:12px}' +
    '.wk-l em{display:block;font-style:normal;color:var(--dim,inherit);font-size:11px;margin-top:2px}' +
    '.wk-l.q{font-size:12px;padding:3px 10px;color:var(--sub,inherit)}.wk-l.q::after{content:none}' +
    '.wk-l::after{content:"규칙(주식 몫)은 그대로 · 과거 비율이며 앞날 보장 아님";display:block;color:var(--dim,inherit);font-size:11px}';
  document.head.appendChild(css);
  new MutationObserver(function(){ if (!busy) paint(); }).observe(document.documentElement, {childList: true, subtree: true});
  load(); setInterval(load, 600000);
})();
