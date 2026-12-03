/* 🌤 12/3 이번 주 방향 (사용자 「띄워」) — 🏁 선까지 경주의 코스피·코스닥 줄 바로 밑에 한 줄
   근거: 오라클 검증 k1203_alike2 B — 「급등 후 급락」 장(15개 지수·사건 약 64번)끼리만 비교해 미리 정한 기준을 넘은 2칸
     · 미국 S&P500 5일 +2%↑  → 다음 5거래일 오른 비율 2014 앞 55% vs 47% · 2015 뒤 68% vs 49%
     · 미국 반도체 5일 +4%↑ → 54% vs 46% · 59% vs 50%
   자료: archive/x/live_ix.json 의 week (live.yml 10분마다 ix_real.py) · 주식 몫 규칙은 안 바꿈 · 앞날 보장 아님
   끄기: index.html 에서 weekdir.js 줄 빼기 */
(function(){
  var W = null, busy = false;
  function load(){
    fetch("archive/x/live_ix.json?t=" + Math.floor(Date.now() / 300000)).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ W = j && j.week; paint(); }).catch(function(){});
  }
  function sg(v){ return (v > 0 ? "+" : "") + v.toFixed(1) + "%"; }
  function line(k){
    var m = W && W[k]; if (!m || !m.alike) return "";
    var on = [];
    if (W.d2) on.push("S&P500 5일 " + sg(W.sp.chg5));
    if (W.d5) on.push("미 반도체 5일 " + sg(W.sox.chg5));
    var p = W.d2 ? "55~68%" : "54~59%";
    return on.length
      ? '<span class="wk-l up"><b>🌤 이번 주 위쪽 우세</b><small>' + on.join(" · ") + ' → 닮은 장(급등 뒤 급락)에서 5일 뒤 오른 비율 ' + p + ' · 평소 46~50%</small></span>'
      : '<span class="wk-l"><b>⛅ 이번 주 신호 없음</b><small>S&P500 5일 ' + sg(W.sp.chg5) + ' · 미 반도체 5일 ' + sg(W.sox.chg5) + ' — 오르고 내릴 확률 반반 쪽</small></span>';
  }
  function paint(){
    if (!W || busy) return; busy = true;
    try {
      ["kospi", "kosdaq"].forEach(function(k){
        var b = document.querySelectorAll('.ezr-r[data-ezrace="' + k + '"]');
        for (var i = 0; i < b.length; i++){
          var n = b[i].nextElementSibling, h = line(k);
          if (n && n.classList && n.classList.contains("wk-l")) { if (n.getAttribute("data-h") === h) continue; n.parentNode.removeChild(n); }
          if (!h) continue;
          var d = document.createElement("div"); d.innerHTML = h; var el = d.firstChild; el.setAttribute("data-h", h);
          b[i].parentNode.insertBefore(el, b[i].nextSibling);
        }
      });
    } catch(_) {}
    busy = false;
  }
  var css = document.createElement("style");
  css.textContent = '.wk-l{display:block;margin:-2px 0 8px 0;padding:6px 10px;border-radius:10px;background:var(--panel2,rgba(127,127,127,.08));color:var(--text,inherit);font-size:13px;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}' +
    '.wk-l b{display:block;font-size:13.5px}.wk-l small{display:block;color:var(--sub,inherit);font-size:12px}.wk-l b{color:var(--text,inherit)}.wk-l.up b{color:#16a34a}' +
    '.wk-l::after{content:"규칙(주식 몫)은 그대로 · 과거 비율이며 앞날 보장 아님";display:block;color:var(--dim,inherit);font-size:11px;margin-top:2px}';
  document.head.appendChild(css);
  new MutationObserver(function(){ if (!busy) paint(); }).observe(document.documentElement, {childList: true, subtree: true});
  load(); setInterval(load, 600000);
})();
