/* CH Investing — 🌌 12/27 첫 화면 그래픽 (사용자 「뭐 확 좋아진 게 없어 뵈는데 · 우와 소리 나오게 업그레이드 해」)
   글·숫자·판정은 한 글자도 안 바꿈 — 🏠 오늘 맨 위를 「그림」으로. 지우려면 index.html 📦list 에서 이 줄만 빼면 원래대로 (주소 뒤 ?nopro=1 로도 꺼짐).
   ① 오늘 판정 카드: 밋밋한 남색 판 → 움직이는 밤하늘(오로라 빛 · 판정 색 따라: 지키기 남보라 · 늘리기 초록 · 줄이기 자주) · 이모지 날씨 → 움직이는 그림(해 빛살·구름·빗방울)
   ② 「다시 사는 선까지 몇 %」를 그림 한 줄로: 카드가 말한 문장(「50일선 …까지 1.0%」)에서 숫자를 그대로 읽어 지금 자리 ●와 선 ┃ 를 그림 — 새 숫자는 만들지 않음(문장을 못 읽으면 안 그림)
   ③ 코스피·코스닥 칸: 최근 30거래일 종가 흐름 선(archive/mb/market/history.csv · 시황 저장소가 매일 쌓는 종가) — 그려지며 나타남
   ④ 등락 % 숫자가 0에서 올라오며 멈춤(처음 한 번) · 카드가 차례로 떠오름(처음 한 번)
   ⑤ 아래 탭: 지금 탭 아이콘 뒤 알약 모양 표시
   2회차(사용자 「지금부터 넓혀」) ⑥ 🌐 시장 맨 위 카드: 새벽 바다색 장면 + 오른 곳·내린 곳 비율 띠(칩 숫자 그대로) ⑦ 🛍 상품 숫자 칸: 첫 칸 장면·큰 숫자·올라오는 숫자 ⑧ 📝 제안서: 「고객이 이렇게 물으면」 보라 띠 · 단계 표시
   3회차(사용자 「넓히고 디자인 두배 더 좋게」) ⑨ 바탕 빛 번짐·상표·위 탭 ⑩ 카드 한 벌(둥글기 22·깊은 그림자) ⑪ 13곳 타일 광택 ⑫ 주문서 단추·입구 아이콘 ⑬ 시황 맨 위 저녁 장면 ⑭ 시장 흐름 묶음 아이콘 ⑮ 종목 머리 띠 ⑯ 연구실·메뉴 찾기 ⑰ 색 단추 한 벌
   4회차(사용자 「남은 것들도 다 진행해」) ⑱ 파란 큰 단추 한 벌 ⑲ 수급 숫자 칸 ⑳ 세무계산기·배당비교 ㉑ 찾기·설명·전체 화면 창 ㉒ 입력칸 ㉓ 떠 있는 뒤로·접기 단추 유리
   5회차(사용자 「전체적인 디자인, 레이아웃도 고퀄리티로」) ㉔ 오늘·시장·종목 여백을 나머지 화면 값으로 ㉕ 주문서 큰 한마디·담는 곳/쉬는 곳 칩·보내기 단추 가로 가득 ㉖ 종목 줄 여백
   6회차(사용자 「…다른 투자 어플들보다 몇 배 더 좋게」) ㉗ 읽은 만큼 선 ㉘ 칩 단추 40px·누름 반응 ㉙ 시장 한 장 창 손잡이·아래로 밀어 닫기 ㉚ 새 돈이면 펼친 칸 ㉛ 옆으로 밀어 옆 탭
   7회차(사용자 「네 추천대로」) ㉜ 화면이 자리 잡을 때까지 본문을 가렸다 한 번에 보여 줌(탭 옮길 때 최대 0.4초 · 처음 열 때 최대 2초)
   움직임 줄이기(prefers-reduced-motion) 켜진 기기에서는 전부 멈춘 그림. */
(function(){
  "use strict";
  var D = document, H = D.documentElement, W = window;
  if (/[?&]embed=1/.test(location.search) || /[?&]nopro=1/.test(location.search)) return;
  try { if (localStorage.getItem("pro_off") === "1" || localStorage.getItem("wow_off") === "1") return; } catch(e) {}
  H.setAttribute("data-wv", "1");
  var CALM = false; try { CALM = W.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch(e) {}
  var P = "html[data-wv] ", L = "html[data-wv][data-ui=light] ", K = "html[data-wv][data-ui=dark] ";
  var css =
    /* ① 판정 카드 */
    P + ".say-head.ez{position:relative;overflow:hidden;isolation:isolate;border-radius:26px!important;padding:20px 18px 16px!important;" +
      "background:linear-gradient(150deg,#0a1230 0%,#14205a 52%,#2a2f8f 100%)!important;" +
      "box-shadow:0 22px 44px -22px rgba(30,40,140,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez.w-up{background:linear-gradient(150deg,#04221b 0%,#0a4f3e 52%,#0f7f5c 100%)!important;box-shadow:0 22px 44px -22px rgba(10,110,80,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez.w-down{background:linear-gradient(150deg,#260914 0%,#571230 52%,#8a1c3c 100%)!important;box-shadow:0 22px 44px -22px rgba(130,25,60,.75),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".say-head.ez>*:not(.wv-bg){position:relative;z-index:1}" +
    ".wv-bg{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit}" +
    ".wv-bg i{position:absolute;border-radius:50%;filter:blur(34px);opacity:.75;will-change:transform}" +
    ".wv-bg i.a{width:210px;height:210px;right:-60px;top:-90px;background:#5b7cff;animation:wvA 13s ease-in-out infinite alternate}" +
    ".wv-bg i.b{width:180px;height:180px;left:-70px;bottom:-110px;background:#b06bff;opacity:.5;animation:wvB 17s ease-in-out infinite alternate}" +
    ".wv-bg i.c{width:110px;height:110px;left:38%;top:30%;background:#39d0ff;opacity:.22;animation:wvA 21s ease-in-out infinite alternate-reverse}" +
    ".w-up .wv-bg i.a{background:#3ee08f}.w-up .wv-bg i.b{background:#ffe066;opacity:.35}.w-up .wv-bg i.c{background:#7dffcf}" +
    ".w-down .wv-bg i.a{background:#ff5a7a}.w-down .wv-bg i.b{background:#ff9d4d;opacity:.35}.w-down .wv-bg i.c{background:#ff7ab8}" +
    ".wv-bg u{position:absolute;inset:0;text-decoration:none;opacity:.5;background-image:radial-gradient(rgba(255,255,255,.9) 0.7px,transparent 1.1px);background-size:46px 38px;background-position:7px 11px;" +
      "-webkit-mask-image:linear-gradient(to bottom,#000,transparent 70%);mask-image:linear-gradient(to bottom,#000,transparent 70%)}" +
    "@keyframes wvA{0%{transform:translate(0,0) scale(1)}100%{transform:translate(-46px,38px) scale(1.25)}}" +
    "@keyframes wvB{0%{transform:translate(0,0) scale(1)}100%{transform:translate(60px,-34px) scale(1.2)}}" +
    P + ".say-head.ez .ez-hd{gap:14px;align-items:center;margin-bottom:14px}" +
    P + ".say-head.ez .say-h1{font-size:21.5px!important;line-height:1.3!important;font-weight:900;letter-spacing:-.5px;text-wrap:balance;text-shadow:0 1px 12px rgba(0,0,20,.35)}" +
    P + ".say-head.ez .ez-h2{margin-top:6px;font-size:16px;line-height:1.42;letter-spacing:-.2px;text-wrap:pretty}" +
    /* 🩹 12/27 저녁 종합 검사: 날씨 그림을 SVG 안에서 움직였더니 가만히 둬도 1초에 60번 화면 계산(LayoutCount 15초 900회 · 일 1.2초 — 끄면 0.12초) → 그림은 그대로 두고 「겹친 HTML 조각」을 통째로 움직이게(계산 없이 합성만) · 깜빡이는 점도 그림자 대신 고리 조각 · 단추 빛 지나가기는 뺌 · 화면 밖이면 멈춤 */
    P + ".say-head.ez .ez-ic[data-wvi]{font-size:0;width:64px;height:64px;flex:0 0 64px;display:block;position:relative;filter:drop-shadow(0 6px 14px rgba(0,0,30,.35))}" +
    ".wv-l{position:absolute;display:block;will-change:transform}.wv-l svg{display:block;width:100%;height:100%;overflow:visible}" +
    ".wv-sun{left:0;top:0;width:64px;height:64px;animation:wvSpin 26s linear infinite}" + ".wv-sun.sm{left:-3px;top:-5px;width:46px;height:46px}" +
    ".wv-cld{left:10px;top:24px;width:52px;height:36px;animation:wvDrift 6.5s ease-in-out infinite alternate}" + ".wv-cld.hi{left:6px;top:6px}" +
    ".wv-dr{width:3.5px;height:10px;border-radius:3px;background:#8fd0ff;top:42px;animation:wvRain 1.25s linear infinite;opacity:0}.wv-dr.d1{left:20px}.wv-dr.d2{left:32px;animation-delay:.42s}.wv-dr.d3{left:44px;animation-delay:.84s}" +
    "@keyframes wvSpin{to{transform:rotate(360deg)}}" +
    "@keyframes wvDrift{0%{transform:translateX(-2.5px)}100%{transform:translateX(3px)}}" +
    "@keyframes wvRain{0%{transform:translate(0,-3px) rotate(14deg);opacity:0}25%{opacity:1}100%{transform:translate(-3px,13px) rotate(14deg);opacity:0}}" +
    ".wv-off .wv-bg i,.wv-off .wv-l,.wv-off .wv-gm:after,.wv-off~* .wv-end:after{animation-play-state:paused!important}" +
    P + ".say-head.ez .say-bd{gap:9px;margin-top:2px}" +
    P + ".say-head.ez .say-bd b{font-size:13.5px!important;padding:5px 13px!important;box-shadow:0 4px 14px -4px rgba(0,0,0,.5)}" +
    P + ".say-head.ez .say-bd span{font-size:13px!important;color:rgba(226,232,255,.82)!important}" +
    /* ② 선까지 거리 그림 */
    ".wv-g{position:relative;margin:2px 2px 16px;height:46px}" +
    ".wv-gt{position:absolute;left:0;right:0;top:20px;height:8px;border-radius:99px;background:rgba(255,255,255,.14);box-shadow:0 1px 0 rgba(0,0,0,.25) inset}" +
    ".wv-gf{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,rgba(255,255,255,.08),#ffe27a);width:0;transition:width 1.1s cubic-bezier(.2,.8,.2,1) .25s}" +
    ".wv-g.over .wv-gf{background:linear-gradient(90deg,rgba(255,255,255,.08),#7dffb0)}" +
    ".wv-gl{position:absolute;top:-7px;bottom:-7px;width:2px;margin-left:-1px;border-radius:2px;background:#fff;box-shadow:0 0 10px rgba(255,255,255,.8)}" +
    ".wv-gm{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#ffe27a;border:3px solid #fff;left:0;transition:left 1.1s cubic-bezier(.2,.8,.2,1) .25s}" +
    ".wv-gm:after{content:'';position:absolute;left:-3px;top:-3px;right:-3px;bottom:-3px;border-radius:50%;border:2px solid #ffe27a;will-change:transform,opacity;animation:wvRing 2s ease-out infinite}" +
    ".wv-g.over .wv-gm{background:#7dffb0}.wv-g.over .wv-gm:after{border-color:#7dffb0}" +
    "@keyframes wvRing{0%{transform:scale(.7);opacity:.85}100%{transform:scale(2.3);opacity:0}}" +
    ".wv-gx{position:absolute;font-size:12px;line-height:1;font-weight:800;white-space:nowrap;color:#fff;letter-spacing:-.2px}" +
    ".wv-gx.now{top:0;transform:translateX(-50%);color:#ffe9a3;left:0;transition:left 1.1s cubic-bezier(.2,.8,.2,1) .25s}.wv-g.over .wv-gx.now{color:#b7ffd2}" +
    ".wv-gx.ln{bottom:-2px;transform:translateX(-50%);color:rgba(255,255,255,.92)}" +
    /* ③ 지수 칸 흐름 선 */
    P + ".say-ts{gap:12px!important}" +
    P + ".say-ts>div.wv-t{position:relative;overflow:hidden;padding:13px 15px 0!important;border-radius:20px!important;min-height:124px}" +
    P + ".say-ts>div.wv-t small{font-size:13px!important;font-weight:700}" +
    P + ".say-ts>div.wv-t p{margin-top:3px!important}" + P + ".say-ts>div.wv-t b{font-size:clamp(22px,7vw,27px)!important;letter-spacing:-.6px}" +
    P + ".say-ts>div.wv-t em{font-size:14px!important}" +
    ".wv-sp{display:block;width:calc(100% + 30px);height:46px;margin:6px -15px 26px}" +
    ".wv-sp .ln{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;opacity:0;animation:wvFade .7s ease .15s forwards}" +   /* 12/27: 「선 그리기」 효과(pathLength + non-scaling-stroke)는 아이폰 사파리에서 선이 3분의 2쯤에서 끊긴 채 남아(사용자 화면) 서서히 나타나기로 바꿈 */
    ".wv-sp .l2{fill:none;stroke:var(--sub);stroke-width:1.4;stroke-dasharray:3 3;vector-effect:non-scaling-stroke;opacity:.6}" +
    ".wv-cap u{display:inline-block;width:14px;height:0;border-top:1.5px dashed var(--sub);vertical-align:middle;margin-right:3px;text-decoration:none}" +
    ".wv-sp .ar{opacity:0;animation:wvFade .8s ease 1s forwards}" +
    "@keyframes wvDraw{to{stroke-dashoffset:0}}@keyframes wvFade{to{opacity:1}}" +
    ".wv-cap{position:absolute;left:15px;right:10px;bottom:6px;z-index:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2;font-style:normal;font-size:11.5px;font-weight:700;color:var(--sub);letter-spacing:-.2px;opacity:.85}" +
    ".wv-end{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;opacity:0;animation:wvFade .4s ease 1.4s forwards}" +
    ".wv-end:after{content:'';position:absolute;left:-2px;top:-2px;right:-2px;bottom:-2px;border-radius:50%;border:2px solid var(--wvc);will-change:transform,opacity;animation:wvRing 2.4s ease-out 1.6s infinite;opacity:0}" +
    /* ④ 차례로 떠오름(처음 한 번) */
    "@keyframes wvUp{from{opacity:0;transform:translateY(14px) scale(.985)}to{opacity:1;transform:none}}" +
    "html.wv-first #sayhero>.say-ts{animation:wvUp .5s cubic-bezier(.2,.8,.2,1) .02s both}" +
    "html.wv-first #sayhero>.say-head{animation:wvUp .55s cubic-bezier(.2,.8,.2,1) .10s both}" +
    "html.wv-first #sayhero>.pb3{animation:wvUp .55s cubic-bezier(.2,.8,.2,1) .20s both}" +
    /* ④-2 「이 화면 고객에게 한 장」 단추 — 빛이 지나가는 그라데이션 */
    P + "#sayhero>.say-cta{background-image:linear-gradient(110deg,#2563eb 0%,#4f46e5 38%,#7c6cff 50%,#4f46e5 62%,#2563eb 100%)!important;background-size:240% 100%!important;background-position:100% 0;border-color:transparent!important;color:#fff!important;" +
      "box-shadow:0 14px 26px -14px rgba(79,70,229,.9)!important}" +
    /* ⑥ 🌐 시장 맨 위 카드 — 새벽 바다색 장면 */
    P + "#mk24 .mk-card.mk-top{position:relative;overflow:hidden;isolation:isolate;border:0!important;border-radius:26px!important;padding:20px 18px 14px!important;color:#fff!important;" +
      "background:linear-gradient(155deg,#041c2c 0%,#0a4466 50%,#1668a8 100%)!important;box-shadow:0 22px 44px -22px rgba(12,80,140,.8),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + "#mk24 .mk-top>*:not(.wv-bg){position:relative;z-index:1}" +
    P + "#mk24 .mk-top .wv-bg i.a{background:#2fd6c4}" + P + "#mk24 .mk-top .wv-bg i.b{background:#5a8cff;opacity:.55}" + P + "#mk24 .mk-top .wv-bg i.c{background:#ffd37a;opacity:.18}" +
    P + "#mk24 .mk-top .mk-when{color:rgba(220,236,255,.78)!important;font-size:13px}" +
    P + "#mk24 .mk-top .mk-h1{color:#fff!important;font-size:21.5px!important;line-height:1.34!important;letter-spacing:-.5px;text-wrap:balance;text-shadow:0 1px 12px rgba(0,10,30,.4)}" +
    P + "#mk24 .mk-top .mk-h2{color:#ffe9a3!important;font-size:15px!important;font-weight:700;margin-top:8px!important;text-wrap:pretty}" +
    P + "#mk24 .mk-top .mk-ch{gap:7px!important;margin:10px 0 12px!important}" +
    P + "#mk24 .mk-top .mk-ch span{background:rgba(255,255,255,.12)!important;color:rgba(232,242,255,.9)!important;border-radius:14px!important;padding:9px 4px 8px!important;font-size:12.5px!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}" +
    P + "#mk24 .mk-top .mk-ch span b{color:#fff!important;font-size:23px!important;line-height:1.15;letter-spacing:-.5px}" +
    P + "#mk24 .mk-top .mk-ch span.up b{color:#ff9aa2!important}" + P + "#mk24 .mk-top .mk-ch span.dn b{color:#9cc8ff!important}" + P + "#mk24 .mk-top .mk-ch span.hot b{color:#ffd37a!important}" +
    P + "#mk24 .mk-top .mk-ch span.hot{background:rgba(255,190,90,.18)!important}" +
    P + "#mk24 .mk-top .mk-rl{border-top-color:rgba(255,255,255,.14)!important;padding-top:12px!important}" +
    P + "#mk24 .mk-top .mk-rs em{color:#fff!important;font-size:13px}" + P + "#mk24 .mk-top .mk-rs small{color:rgba(220,236,255,.7)!important}" + P + "#mk24 .mk-top .mk-ra{color:rgba(220,236,255,.5)!important}" +
    P + "#mk24 .mk-top .mk-rs b{font-size:14px}" + P + "#mk24 .mk-top .mk-rs b.up{color:#ff9aa2!important}" + P + "#mk24 .mk-top .mk-rs b.dn{color:#9cc8ff!important}" + P + "#mk24 .mk-top .mk-rs b i{color:rgba(220,236,255,.7)!important}" +
    P + "#mk24 .mk-top .mk-rs.on{background:rgba(80,230,150,.18)!important}" + P + "#mk24 .mk-top .mk-rs.on small{color:#8ff0b8!important}" +
    ".wv-br{display:flex;gap:3px;height:10px;margin:14px 0 0;border-radius:99px;overflow:hidden}" +
    ".wv-br i{display:block;height:100%;flex:0 0 0;border-radius:3px;transition:flex-basis 1.1s cubic-bezier(.2,.8,.2,1) .2s}" +
    ".wv-br i.u{background:linear-gradient(90deg,#ff6b78,#ff9aa2)}.wv-br i.d{background:linear-gradient(90deg,#6aa5ff,#9cc8ff)}.wv-br i.z{background:rgba(255,255,255,.25)}" +
    /* ⑦ 🛍 상품 숫자 칸 — 첫 칸은 장면, 나머지는 색 띠 */
    P + ".mg-kv{gap:10px!important}" +
    P + ".mg-kv>div{position:relative;overflow:hidden;border-radius:20px!important;padding:14px 14px 13px!important}" +
    P + ".mg-kv>div b{display:block;margin:2px 0 3px;line-height:1.3}" + P + ".mg-kv>div b.wv-n{font-size:25px!important;letter-spacing:-.7px;line-height:1.25}" +
    P + ".mg-kv>div small{font-size:13px!important;font-weight:700}" +
    P + ".mg-kv>div:before{content:'';position:absolute;right:-34px;top:-34px;width:96px;height:96px;border-radius:50%;background:var(--wvk,#3182f6);opacity:.13;pointer-events:none}" +
    P + ".mg-kv>div:nth-child(2){--wvk:#12b886}" + P + ".mg-kv>div:nth-child(3){--wvk:#7c5cff}" + P + ".mg-kv>div:nth-child(4){--wvk:#f59f00}" +
    P + ".mg-kv>div:first-child{border-color:transparent!important;color:#fff;background:radial-gradient(120px 90px at 100% 0%,rgba(120,150,255,.75),transparent 70%),radial-gradient(140px 110px at 0% 110%,rgba(176,107,255,.5),transparent 70%),linear-gradient(150deg,#0a1230,#1a2670 70%,#2a2f8f)!important;" +
      "box-shadow:0 18px 34px -20px rgba(30,40,140,.85),0 0 0 1px rgba(255,255,255,.08) inset!important}" +
    P + ".mg-kv>div:first-child:before{display:none}" +
    P + ".mg-kv>div:first-child small{color:rgba(226,232,255,.85)!important}" + P + ".mg-kv>div:first-child em{color:rgba(226,232,255,.72)!important}" +
    P + "#main .mg-kv>div:first-child b," + P + "#main .mg-kv>div:first-child b.up," + P + "#main .mg-kv>div:first-child b.dn," + P + "#main .mg-kv>div:first-child b.down{color:#ffe27a!important;text-shadow:0 2px 14px rgba(255,226,122,.35)}" +
    P + ".mg-kv>div:first-child .ez-term{color:inherit!important}" +
    /* ⑧ 📝 제안서 — 「고객이 이렇게 물으면」 띠 · 단계 표시 */
    P + "#qaprop.qa-prop{position:relative;overflow:hidden;border:0!important;border-radius:22px!important;padding:16px 44px 16px 18px!important;color:#fff!important;font-size:17px!important;font-weight:800!important;line-height:1.35;" +
      "background:radial-gradient(150px 100px at 100% 0%,rgba(255,255,255,.28),transparent 70%),linear-gradient(120deg,#4f46e5 0%,#7c3aed 55%,#c026d3 100%)!important;box-shadow:0 18px 32px -18px rgba(124,58,237,.9)!important}" +
    P + "#qaprop.qa-prop small{display:block;margin-top:4px;color:rgba(255,255,255,.86)!important;font-size:13.5px!important;font-weight:600}" +
    P + "#qaprop.qa-prop:after{content:'›';position:absolute;right:16px;top:50%;transform:translateY(-54%);font-size:26px;font-weight:400;color:rgba(255,255,255,.9)}" +
    P + ".ezw-s{gap:7px!important}" +
    P + ".ezw-s button span{white-space:nowrap;letter-spacing:-.4px}" + P + ".ezw-s button{border-radius:16px!important;padding:9px 1px 8px!important;font-size:12.5px!important;transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease}" +
    P + ".ezw-s button b{width:26px!important;height:26px!important;font-size:14px!important}" +
    P + ".ezw-s button.on{border-color:transparent!important;color:#fff!important;background:linear-gradient(135deg,#2563eb,#6d5cff)!important;box-shadow:0 12px 22px -12px rgba(79,70,229,.95)!important;transform:translateY(-2px)}" +
    P + ".ezw-s button.on b{background:#fff!important;color:#2f55e6!important}" +
    P + ".ezw-s button.ok{border-color:rgba(46,204,113,.5)!important}" +
    "@media (prefers-reduced-motion:reduce){.wv-br i{transition:none!important}}" +
    /* ───────── 3회차(사용자 「넓히고 디자인 두배 더 좋게」) — 앱 전체 한 벌 ───────── */
    /* ⑨ 바탕: 맨 위에 옅은 빛 번짐 · 머리줄 상표 그라데이션 · 위 작은 탭 */
    L + "body{background-image:radial-gradient(820px 360px at 8% -90px,rgba(99,102,241,.20),transparent 70%),radial-gradient(640px 320px at 105% -60px,rgba(56,189,248,.18),transparent 70%)!important;background-repeat:no-repeat!important}" +
    K + "body{background-image:radial-gradient(820px 380px at 8% -90px,rgba(99,102,241,.34),transparent 70%),radial-gradient(640px 340px at 105% -60px,rgba(34,211,238,.16),transparent 70%)!important;background-repeat:no-repeat!important}" +
    L + "header{background:rgba(244,246,252,.72)!important}" +
    L + "header .brand{background:linear-gradient(90deg,#0f172a 30%,#4338ca);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    K + "header .brand{background:linear-gradient(90deg,#ffffff 30%,#a5b4fc);-webkit-background-clip:text;background-clip:text;color:transparent}" +
    P + ".tabs .tab{border-radius:999px!important;font-weight:700;transition:background-color .2s ease,color .2s ease,box-shadow .2s ease,transform .12s ease}" +
    P + "header .tabs.sub .tab.on," + P + ".tabs .tab.on{background:linear-gradient(135deg,#1e2a78,#4f46e5 70%,#7c6cff)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 18px -10px rgba(79,70,229,.9)!important}" +
    P + "#main .hero h1{font-size:27px!important;font-weight:900!important;letter-spacing:-.8px}" +
    /* ⑩ 카드 한 벌 — 더 둥글게 · 깊이 있는 그림자 · 제목 또렷하게 */
    L + "{--pro-sh:0 1px 1px rgba(20,28,60,.03),0 14px 32px -16px rgba(40,50,120,.22);--pro-sh2:0 2px 3px rgba(20,28,60,.05),0 22px 44px -18px rgba(40,50,120,.34)}" +
    P + "#main .card:not(.mn-c)," + P + ".mk-card:not(.mk-why):not(.mk-top)," + P + ".say-sh," + P + "#saylist," + P + "#hpgo," + P + ".pb3>.pb-c," + P + ".pb3>.pb-fold," + P + ".ez-open," + P + "#msbar," + P + "#pickbox," + P + "#mnbox>section.mn-c{border-radius:22px!important}" +
    K + "#main .card:not(.mn-c)," + K + ".mk-card:not(.mk-top)," + K + "#hpgo," + K + ".pb3>.pb-c," + K + ".pb3>.pb-fold," + K + "#saylist," + K + "#pickbox," + K + "#msbar{border-color:rgba(255,255,255,.07)!important;box-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 18px 36px -24px rgba(0,0,0,.8)!important;background-image:linear-gradient(180deg,rgba(255,255,255,.025),rgba(255,255,255,0) 120px)}" +
    P + "#main .card>h3," + P + "#main h3.tt-h," + P + ".mk-card>.mk-hd b," + P + ".mk-card h3{letter-spacing:-.4px;font-weight:900}" +
    /* ⑪ 13곳 타일 — 유리 광택 · 깊이 */
    L + ".mk-t{background-image:linear-gradient(160deg,rgba(255,255,255,.34),rgba(255,255,255,0) 55%)!important;box-shadow:0 0 0 1px rgba(255,255,255,.55) inset,0 12px 20px -14px rgba(30,40,90,.45)!important;border-radius:18px!important}" +
    K + ".mk-t{background-image:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,0) 58%)!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset,0 12px 20px -14px rgba(0,0,0,.8)!important;border-radius:18px!important}" +
    /* 🩹 종합 검사: 「선에 걸친 곳」 타일 깜빡임이 테두리 색을 1초에 60번 다시 칠함(시장 탭 가만히 15초에 계산 900번) → 같은 깜빡임을 겹친 조각의 투명도로(합성만) */
    P + ".mk-t.edge{animation:none!important;outline:0!important;position:relative}" +
    L + ".mk-t.edge:after{border:1.5px dashed rgba(25,31,40,.62)}" + K + ".mk-t.edge:after{border:1.5px dashed rgba(238,241,246,.7)}" +
    P + ".mk-t.edge:after{content:'';position:absolute;left:0;top:0;right:0;bottom:0;border-radius:inherit;pointer-events:none;will-change:opacity;animation:wvBlink 1.8s ease-in-out infinite}" +
    "@keyframes wvBlink{0%,100%{opacity:1}50%{opacity:.3}}" +
    "@media (prefers-reduced-motion:reduce){" + P + ".mk-t.edge:after{animation:none}}" +
    P + ".mk-t b{letter-spacing:-.6px}" + P + ".mk-t:active{transform:scale(.97)}" + P + ".mk-t{transition:transform .14s ease}" +
    /* ⑫ 🏠 오늘의 주문서 — 제목·단추 */
        P + ".pb-or>.pb-hd b{font-size:18.5px!important;letter-spacing:-.4px}" +
    P + ".pb-or .pb-tg{gap:10px!important}" +
    P + ".pb-or .pb-tg button{border-radius:16px!important;min-height:50px;font-weight:800!important;transition:transform .12s ease,box-shadow .2s ease}" +
    P + ".pb-or .pb-tg button:first-child{background:linear-gradient(135deg,#2563eb,#6d5cff)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important}" +
    P + "#hpgo button .hg-i{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center;border-radius:14px;font-size:22px!important;background:linear-gradient(135deg,rgba(56,189,248,.22),rgba(99,102,241,.22))}" +
    P + "#hpgo button:nth-child(2) .hg-i{background:linear-gradient(135deg,rgba(52,211,153,.24),rgba(250,204,21,.22))}" +
    /* ⑬ 🌐 시황 맨 위 카드 — 보랏빛 저녁 장면 */
    P + ".hero2.mk-strip{position:relative;overflow:hidden;border:0!important;border-radius:26px!important;padding:20px 18px 16px!important;color:#fff!important;" +
      "background:radial-gradient(240px 170px at 100% 0%,rgba(255,150,210,.42),transparent 70%),radial-gradient(260px 200px at 0% 110%,rgba(110,120,255,.5),transparent 70%),linear-gradient(150deg,#170a33 0%,#3a1870 55%,#6d2aa3 100%)!important;" +
      "box-shadow:0 22px 44px -22px rgba(90,40,160,.85),0 2px 0 rgba(255,255,255,.10) inset,0 0 0 1px rgba(255,255,255,.07) inset!important}" +
    P + ".mk-strip .hero2-t," + P + ".mk-strip .hero2-t b," + P + ".mk-strip .hero2-t .ez-term{color:#fff!important}" +
    P + ".mk-strip .hero2-t{letter-spacing:-.5px!important;text-shadow:0 1px 12px rgba(10,0,30,.4)}" +
    P + ".mk-strip .hero2-t .ez-term{text-decoration-color:rgba(255,255,255,.55)!important;border-bottom-color:rgba(255,255,255,.55)!important}" +
    P + ".mk-strip .hero2-t em{background:rgba(255,255,255,.13)!important;border-left-color:#ffe27a!important;color:#fff!important;box-shadow:0 0 0 1px rgba(255,255,255,.08) inset}" +
    P + ".mk-strip .hero2-k," + P + ".mk-strip .hero2-k span{color:rgba(232,224,255,.78)!important}" +
    P + ".hero2.mk-strip>.clp-btn{background:rgba(255,255,255,.14)!important;border-color:rgba(255,255,255,.2)!important;color:#fff!important}" +
    /* ⑭ 🧭 시장 흐름 — 묶음 머리 아이콘 */
    P + ".cg-h .cg-i{width:50px!important;height:50px!important;flex:0 0 50px;display:flex!important;align-items:center;justify-content:center;border-radius:17px!important;font-size:25px!important;border:0!important;" +
      "background:linear-gradient(135deg,#ffd76a,#ff9f43)!important;box-shadow:0 14px 22px -14px rgba(255,159,67,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-h~.cg-h .cg-i{background:linear-gradient(135deg,#5eead4,#22a6f2)!important;box-shadow:0 14px 22px -14px rgba(34,166,242,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-h~.cg-h~.cg-h .cg-i{background:linear-gradient(135deg,#a5b4fc,#7c3aed)!important;box-shadow:0 14px 22px -14px rgba(124,58,237,.95),0 1px 0 rgba(255,255,255,.5) inset!important}" +
    P + ".cg-chip{border-radius:999px!important;font-weight:700}" + L + ".cg-chip{box-shadow:0 8px 16px -12px rgba(40,50,120,.45)}" +
    /* ⑮ 🔍 종목 — 「오늘 눈여겨볼 종목」 머리 띠 */
    P + "#pickbox{padding-top:10px!important}" +
    P + "#pickbox>.pk-h{position:relative;overflow:hidden;border:0!important;border-radius:18px!important;padding:15px 16px!important;margin:0 0 6px!important;color:#fff!important;" +
      "background:radial-gradient(170px 110px at 100% 0%,rgba(190,255,170,.4),transparent 70%),linear-gradient(120deg,#06281f 0%,#0b5a45 55%,#12936a 100%)!important;box-shadow:0 16px 28px -18px rgba(12,120,90,.95)!important}" +
    P + "#pickbox>.pk-h{flex-wrap:wrap;row-gap:4px}" + P + "#pickbox>.pk-h b{flex:1 1 100%;white-space:nowrap;color:#fff!important;font-size:17.5px!important;letter-spacing:-.4px}" + P + "#pickbox>.pk-h span{text-align:left!important;color:rgba(230,255,244,.88)!important}" + P + "#pickbox>.pk-h i{color:#fff!important}" +
    P + "#pickbox .pk-r{border-radius:16px!important}" +
    /* ⑯ 🔬 연구실 · 메뉴 찾기 */
    P + "#msbar{border:0!important;background-image:linear-gradient(var(--panel),var(--panel)),linear-gradient(120deg,#60a5fa,#a78bfa,#f472b6)!important;background-origin:border-box!important;background-clip:padding-box,border-box!important;border:1.5px solid transparent!important}" +
    P + ".hub-c .hub-h{font-size:17px!important;font-weight:900!important;letter-spacing:-.4px}" +
    P + ".hub-c .hub-l button{border-radius:14px;transition:background-color .15s ease}" + P + ".hub-c .hub-l button:active{background:var(--panel2)}" +
    /* ⑰ 색 단추 한 벌 */
    P + "#main .go," + P + "#sheet .go," + P + ".mk-ft button," + P + ".bo-one{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important}" +
    /* ───────── 4회차(사용자 「남은 것들도 다 진행해」) ───────── */
    /* ⑱ 파란 큰 단추는 어디서든 같은 그라데이션(진단하기·생일 넣기·그동안 시황 보기 … — 색으로 찾아 표시) */
    P + ".wv-pri{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)!important;border-radius:16px!important}" +
    /* ⑲ 🧲 수급 */
    P + ".fl-mk .fl-say{font-size:17px!important;font-weight:800!important;line-height:1.45;letter-spacing:-.3px}" +
    P + ".fl-m3{gap:9px!important}" + P + ".fl-m3 .fl-m{border-radius:16px!important;padding:11px 6px 10px!important;border:0!important}" +
    P + ".fl-m3 .fl-m b{font-size:clamp(15px,4.7vw,19px)!important;letter-spacing:-.7px;white-space:nowrap}" +
    P + ".fl-m3 .fl-m:has(b.up){background:linear-gradient(180deg,rgba(240,68,82,.13),rgba(240,68,82,.05))!important}" +
    P + ".fl-m3 .fl-m:has(b.dn){background:linear-gradient(180deg,rgba(49,130,246,.14),rgba(49,130,246,.05))!important}" +
    /* ⑳ 🧾 세무계산기 · 💰 배당비교 */
    P + ".tx-pick{gap:10px!important}" + P + ".tx-pick button{border-radius:20px!important;padding:14px 13px 13px!important;transition:transform .12s ease,box-shadow .2s ease}" +
    L + ".tx-pick button{box-shadow:0 12px 22px -16px rgba(40,50,120,.4)}" +
    P + ".tx-pick button>span:first-child{display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:15px;font-size:24px;margin-bottom:8px;background:linear-gradient(135deg,rgba(255,120,120,.28),rgba(255,190,90,.28))}" +
    P + ".tx-pick button:nth-child(2)>span:first-child{background:linear-gradient(135deg,rgba(96,165,250,.3),rgba(129,140,248,.3))}" +
    P + ".tx-pick button:nth-child(3)>span:first-child{background:linear-gradient(135deg,rgba(45,212,191,.3),rgba(56,189,248,.3))}" +
    P + ".tx-pick button:nth-child(4)>span:first-child{background:linear-gradient(135deg,rgba(250,204,21,.32),rgba(251,146,60,.28))}" +
    P + ".tx-pick button:nth-child(5)>span:first-child{background:linear-gradient(135deg,rgba(74,222,128,.3),rgba(34,197,94,.22))}" +
    P + ".tx-pick button:nth-child(6)>span:first-child{background:linear-gradient(135deg,rgba(192,132,252,.32),rgba(244,114,182,.28))}" +
    P + ".tx-pick button b{font-size:17px!important;letter-spacing:-.4px}" +
    P + ".dv-ns{gap:8px!important}" + P + ".dv-ns button{border-radius:14px!important;min-height:48px;font-weight:800!important;font-size:16.5px!important}" +
    P + ".dv-ex button{border-radius:18px!important;padding:13px 14px!important}" + L + ".dv-ex button{box-shadow:0 10px 20px -16px rgba(40,50,120,.4)}" +
    /* ㉑ 찾기 창 · 조이 설명 창 · 전체 화면 창 */
    P + "#gsq," + P + "#gdq{-webkit-backdrop-filter:blur(10px) saturate(140%);backdrop-filter:blur(10px) saturate(140%)}" +
    P + "#gsq .gs-box{border-radius:26px!important;box-shadow:0 30px 60px -20px rgba(0,0,20,.6)!important;border-color:transparent!important}" +
    P + "#gdq .gd-sh{border-radius:28px 28px 0 0!important;box-shadow:0 -20px 50px -20px rgba(0,0,20,.5)!important}" +
    P + "#sheet .sh-top b{font-size:18px!important;font-weight:900;letter-spacing:-.4px}" + P + "#sheet .sh-x{width:38px!important;height:38px!important}" +
    /* ㉒ 입력칸 */
    P + "#main input[type=text]," + P + "#main input[type=search]," + P + "#main input:not([type])," + P + "#gsq input{border-radius:15px!important;min-height:48px;transition:border-color .15s ease,box-shadow .15s ease}" +
    P + "#main input[type=text]:focus," + P + "#main input[type=search]:focus," + P + "#main input:not([type]):focus," + P + "#gsq input:focus{border-color:#6d5cff!important;box-shadow:0 0 0 4px rgba(109,92,255,.2)!important;outline:none!important}" +
    /* ㉓ 떠 있는 뒤로·접기 단추 — 유리 */
    L + "#backbtn," + L + "#foldbtn{background:rgba(255,255,255,.8)!important;border-color:rgba(20,28,60,.07)!important;box-shadow:0 12px 26px -12px rgba(30,40,90,.5)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}" +
    K + "#backbtn," + K + "#foldbtn{background:rgba(26,32,44,.78)!important;border-color:rgba(255,255,255,.12)!important;box-shadow:0 12px 26px -12px rgba(0,0,0,.9)!important;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}" +
    /* ───────── 5회차(사용자 「전체적인 디자인, 레이아웃도 고퀄리티로」) — 짜임 ─────────
       먼저 잰 것(18화면): 가장자리 16|16 전부 같음 · 카드 안 여백 20/20 이 52칸인데 🏠 오늘·🌐 시장·🔍 종목만 11~15px · 카드 사이 14px 이 34곳인데 그 셋만 8·12·16 섞임 */
    /* ㉔ 🏠·🌐·🔍 여백을 나머지 화면과 같은 값으로 */
    P + "#sayhero{gap:14px!important}" + P + ".pb3{gap:12px!important}" + P + ".pb3>.pb-fold{margin:0!important}" +
    P + ".pb3>.pb-c.pb-or{padding:20px 18px 18px!important}" + P + ".pb3>.pb-c.pb-q{padding:15px 18px!important}" + P + ".pb-fold>summary{padding:16px 18px!important;min-height:56px;align-items:center}" +
    P + "#mk24{gap:14px!important}" + P + "#mk24>.mk-card:not(.mk-top){padding:20px 18px 18px!important}" +
    P + "#saylist," + P + ".say-sh{padding:18px 18px 10px!important}" + P + ".say-why{padding:18px 18px 12px!important}" +
    P + "#hpgo," + P + "#msbar," + P + "#x18home," + P + "#mk24," + P + "#saylist," + P + "#ezmore{margin-bottom:14px!important}" +
    P + "#hpgo button{min-height:76px;padding:15px 18px!important;gap:14px!important}" + P + "#hpgo .hg-t b{font-size:17px!important;letter-spacing:-.3px}" + P + "#hpgo .hg-t span{font-size:14px!important}" +
    P + "#msbar{padding:15px 18px!important;min-height:56px}" +
    /* ㉕ 오늘의 주문서 — 큰 한마디 · 담는 곳/쉬는 곳을 칩으로 */
    P + ".pb-or>.pb-hd{margin-bottom:10px!important;align-items:center}" + P + ".pb-or>.pb-hd span{font-size:13px!important}" +
    P + ".pb-or .pb-o0{font-size:24px!important;letter-spacing:-.7px;line-height:1.25;margin:2px 0 14px!important}" + P + ".pb-or .pb-o0 small{font-size:15px!important;margin-top:6px!important;font-weight:600;letter-spacing:-.2px}" +
    P + ".pb-or .pb-ol{padding:14px 0!important}" + P + ".pb-or .pb-ol.up>span," + P + ".pb-or .pb-ol.dn>span{font-size:16.5px!important}" +
    P + ".pb-or .pb-ol.wv-on{display:block!important}" + P + ".pb-or .pb-ol.wv-on>i{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;background:rgba(250,204,21,.22);font-size:13.5px!important;margin-bottom:10px}" +
    P + ".pb-or .pb-ol.wv-on>span{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}" +
    ".wv-cg{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;row-gap:12px;align-items:start}" +
    ".wv-cg>b{font-size:14px;font-weight:800;color:var(--text);white-space:nowrap;padding-top:6px}" +
    ".wv-cg>div{display:flex;flex-wrap:wrap;gap:6px}" +
    ".wv-cg span{display:inline-flex;align-items:baseline;gap:5px;padding:5px 11px;border-radius:999px;background:var(--panel2);color:var(--sub);font-size:13.5px;font-weight:600;line-height:1.35;white-space:nowrap}" +
    ".wv-cg .in span{background:rgba(240,68,82,.10);color:var(--text);font-weight:700}" + ".wv-cg .in span em{font-style:normal;font-weight:900;color:var(--up,#d42a38)}" +
    P + ".pb-or .pb-onx{padding-top:12px!important;margin-top:0!important;font-size:13.5px!important;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}" +
    P + ".pb-or .at-box{margin-top:12px}" + P + ".pb-or .pb-tg{margin-top:14px!important}" +
    P + "#sayhero>.say-cta{width:100%!important;padding:16px!important;border-radius:18px!important;font-size:17px!important}" +
    /* ㉖ 🔍 종목 */
    P + "#pickbox{padding:10px 16px 14px!important}" + P + "#pickbox .pk-r{padding:14px 15px!important;margin-top:10px}" +
    /* ───────── 6회차(사용자 「레이아웃 디자인 편의성 사용성 등을 다른 투자 어플들보다 몇 배 더 좋게」) — 손맛 ───────── */
    /* ㉗ 얼마나 읽었는지 머리줄 아래 가는 선 */
    "#wvprog{position:absolute;left:0;bottom:0;height:2.5px;width:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899);opacity:0;transition:opacity .25s ease;pointer-events:none;border-radius:0 2px 2px 0}" +
    "html.pro-sc #wvprog{opacity:1}" +
    /* ㉘ 칩 단추 누르는 높이 34~36 → 40px · 줄·카드 누름 반응 */
    P + ".seg2 button," + P + ".cg-chip," + P + ".mk-tsc button," + P + ".dv-ns button," + P + ".rb-tab{min-height:40px}" +
    P + "#hpgo button:active," + P + ".hub-l button:active," + P + "#main .say-l:active," + P + ".pb-fold>summary:active," + P + ".pb-qr:active{background-color:var(--panel2)!important}" +
    P + ".mk-card," + P + "#main .card{-webkit-touch-callout:none}" +
    /* ㉙ 시장 한 장 창: 손잡이 · 아래로 밀어 닫기 · 둥글게 */
    P + "#mk24sh .mk-shb{border-radius:28px 28px 0 0!important;padding-top:10px!important;overscroll-behavior:contain;touch-action:pan-y}" +
    P + "#mk24sh .mk-shb:before{content:'';display:block;width:42px;height:5px;border-radius:99px;background:var(--line);margin:0 auto 12px;opacity:.9}" +
    P + "#mk24sh{-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}" +
    P + "#mk24sh .mk-sq{gap:9px!important}" + P + "#mk24sh .mk-sq span{border-radius:16px!important;padding:11px 6px!important}" +
    P + "#mk24sh .mk-cv{border-radius:20px!important}" + P + "#mk24sh .mk-sb button{border-radius:16px!important;min-height:50px}" +
    P + "#mk24sh .mk-sb button.pri{background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;border-color:transparent!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95)}" +
    /* ㉚ 🔻 새 돈이면 펼친 칸 */
    P + ".pb-fn{margin-top:16px!important}" + P + ".pb-fa{gap:8px!important}" + P + ".pb-fa button," + P + ".pb-stp button{border-radius:14px!important;min-height:44px}" +
    P + ".pb-fa button.on," + P + ".pb-stp button.on{background:linear-gradient(135deg,#1e2a78,#4f46e5 75%)!important;color:#fff!important;border-color:transparent!important;box-shadow:0 10px 18px -10px rgba(79,70,229,.9)}" +
    P + ".pb-stp button.on small{color:rgba(255,255,255,.82)!important}" +
    P + ".pb-fh{font-size:20px!important;line-height:1.38!important;letter-spacing:-.5px;margin:14px 0 10px!important;text-wrap:balance}" +
    P + ".pb-fb{height:14px!important;border-radius:99px!important;overflow:hidden}" +
    P + ".pb-mr>div{border-radius:16px!important;padding:13px 14px!important}" + P + ".pb-mr{gap:9px!important}" +
    P + ".pb-fsend{border-radius:16px!important;padding:14px 12px!important;background:linear-gradient(135deg,#2563eb,#5b4fe8)!important;color:#fff!important;box-shadow:0 14px 22px -14px rgba(79,70,229,.95);font-size:16px!important}" +
    P + ".pb-fsend small{opacity:.9!important;font-size:12.5px!important}" +
    /* 🩹 종합 검사: pro1226 이 누름 영역을 옆으로 4px 넓힌 단추(바꾸기·같이 보내기·선 층 보기)가 칸 넘침 +4px 로 잡힘 → 위아래로만 */
    P + ".lv-go:after," + P + ".at-go:after," + P + ".x23-lk:after{left:0!important;right:0!important}" +
    /* ───────── 7회차(사용자 「네 추천대로」) — ㉜ 자리 잡을 때까지 가렸다 한 번에 ─────────
       화면을 열거나 탭을 옮기면 0.6~1.8초 동안 「그리고 → 다시 그리고 → 카드가 위에 끼어들고 → 뒤늦게 접힘」이 눈에 보였음(종합 검사: 자료가 0.25초씩 늦으면 시황 2.6 · 시장 흐름 2.6 …)
       → 본문(#main)을 잠깐 투명하게 두고, 높이·위쪽 칸 자리가 0.14초 동안 그대로면 서서히 보여 줌. 탭 옮길 땐 길어야 0.4초, 처음 열 땐 받는 자료가 다 올 때까지 · 길어야 2초(오늘·시장은 맨 위 칸이 늦게 와서 3초) 뒤엔 무조건 보여 줌. 머리줄·아래 탭은 그대로 보임. */
    "html.wv-mask #main,html.wv-mask footer{opacity:0!important;transition:none!important}" +
    "html.wv-rev #main{animation:wvRev .16s ease-out both!important}" +
    "#wvsk{position:fixed;left:16px;right:16px;z-index:5;pointer-events:none}" +
    "@keyframes wvRev{from{opacity:0}to{opacity:1}}" +
    "@media (prefers-reduced-motion:reduce){html.wv-rev #main{animation:none!important}}" +
    /* ⑤ 아래 탭 */
    P + "#bnav button .i{width:58px;height:30px!important;border-radius:999px;margin:0 auto;transition:background-color .25s ease,transform .22s cubic-bezier(.3,1.5,.6,1)}" +
    L + "#bnav button.on .i{background:rgba(49,130,246,.14);color:#1b64da}" + L + "#bnav button.on{color:#1b64da!important;font-weight:800!important}" +
    K + "#bnav button.on .i{background:rgba(120,160,255,.20);color:#9ec0ff}" + K + "#bnav button.on{color:#9ec0ff!important;font-weight:800!important}" +
    P + "#bnav button.on .i{transform:none!important}" +
    "@media (prefers-reduced-motion:reduce){.wv-bg i,.wv-l,.wv-gm:after,.wv-end:after{animation:none!important}.wv-dr{opacity:1}.wv-sp .ln{animation:none!important;opacity:1}.wv-sp .ar,.wv-end{opacity:1!important;animation:none!important}" +
      ".wv-gf,.wv-gm,.wv-gx.now{transition:none!important}html.wv-first #sayhero>*{animation:none!important}}";
  function put(){
    var s = D.getElementById("wow1227css");
    if (!s) { s = D.createElement("style"); s.id = "wow1227css"; s.textContent = css; }
    (D.body || D.head).appendChild(s);
  }
  put(); if (D.readyState !== "complete") W.addEventListener("load", function(){ setTimeout(put, 1400); });
  if (!CALM) { H.classList.add("wv-first"); setTimeout(function(){ H.classList.remove("wv-first"); }, 2600); }

  /* 날씨 그림 — 겹친 조각(해 · 구름 · 빗방울) */
  var DEFS = '<defs><radialGradient id="wvs" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c2"/><stop offset=".55" stop-color="#ffd24a"/><stop offset="1" stop-color="#ff9f1a"/></radialGradient>' +
             '<linearGradient id="wvc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfd9f2"/></linearGradient></defs>';
  var SUNS = '<svg viewBox="0 0 48 48" aria-hidden="true">' + DEFS + '<g stroke="#ffd95e" stroke-width="2.6" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.9 38.1l3.5-3.5M34.6 13.4l3.5-3.5"/></g><circle cx="24" cy="24" r="10.5" fill="url(#wvs)"/></svg>';
  var CLDS = '<svg viewBox="0 0 48 32" aria-hidden="true">' + DEFS + '<path d="M12 30c-6 0-10-4.200-10-9.200 0-4.600 3.300-8.300 7.800-9C11.400 5.600 16.800 2 23 2c7.300 0 13.300 5.100 14.500 12 5.100.500 8.500 4.200 8.500 8.400C46 27 42.200 30 37.500 30z" fill="url(#wvc)"/></svg>';
  var ICON = {
    sun: '<i class="wv-l wv-sun">' + SUNS + '</i>',
    part: '<i class="wv-l wv-sun sm">' + SUNS + '</i><i class="wv-l wv-cld">' + CLDS + '</i>',
    rain: '<i class="wv-l wv-cld hi">' + CLDS + '</i><i class="wv-l wv-dr d1"></i><i class="wv-l wv-dr d2"></i><i class="wv-l wv-dr d3"></i>'
  };
  function kind(t){ t = String(t || ""); if (t.indexOf("☀") >= 0) return "sun"; if (t.indexOf("🌧") >= 0 || t.indexOf("⛈") >= 0) return "rain"; if (t.indexOf("⛅") >= 0 || t.indexOf("🌤") >= 0 || t.indexOf("☁") >= 0) return "part"; return ""; }

  /* 화면 밖이면 움직임 멈춤 */
  var io = null; try { io = new IntersectionObserver(function(es){ for (var i = 0; i < es.length; i++) es[i].target.classList.toggle("wv-off", !es[i].isIntersecting); }, {rootMargin: "80px"}); } catch(e) {}
  function watch(el){ if (io && !el.__wvio) { el.__wvio = 1; try { io.observe(el); } catch(e) {} } }

  /* ① ② 판정 카드 */
  function hero(){
    var hd = D.querySelector("#main .say-head.ez"); if (!hd) return; watch(hd);
    if (!hd.querySelector(":scope > .wv-bg")) { var bg = D.createElement("i"); bg.className = "wv-bg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<u></u><i class='a'></i><i class='b'></i><i class='c'></i>"; hd.insertBefore(bg, hd.firstChild); }
    var ic = hd.querySelector(".ez-ic");
    if (ic && !ic.getAttribute("data-wvi")) { var k = kind(ic.textContent); if (k) { ic.setAttribute("data-wvi", k); ic.setAttribute("data-wve", ic.textContent); ic.innerHTML = ICON[k]; } }
    /* ② 문장에서 그대로 읽음 — 「50일선 5,299까지 1.0% 남아」(아래) · 「50일선 … 1.2% 위」(위) */
    var h2 = hd.querySelector(".ez-h2"), t = h2 ? String(h2.textContent || "") : "", g = hd.querySelector(":scope > .wv-g");
    var m = /(\d+일선)[^%]{0,24}?까지\s*([\d.]+)\s*%/.exec(t), over = false;
    if (!m) { m = /(\d+일선)[^%]{0,24}?([\d.]+)\s*%\s*위/.exec(t); over = !!m; }
    var sig = m ? m[1] + "|" + m[2] + "|" + over : "";
    if (!m) { if (g) g.remove(); return; }
    if (g && g.getAttribute("data-s") === sig) return;
    if (g) g.remove();
    var d = parseFloat(m[2]); if (!(d >= 0)) return;
    var LN = 72, pos = over ? LN + Math.sqrt(Math.min(d, 10) / 10) * 23 : LN - Math.sqrt(Math.min(d, 15) / 15) * 60;   /* 가까울 때도 떨어져 보이게 제곱근 눈금 — 그림일 뿐 눈금 숫자는 안 적음 */ pos = Math.max(5, Math.min(96, pos));
    g = D.createElement("div"); g.className = "wv-g" + (over ? " over" : ""); g.setAttribute("data-s", sig); g.setAttribute("aria-hidden", "true");
    g.innerHTML = '<span class="wv-gx now">지금</span><div class="wv-gt"><i class="wv-gf"></i><i class="wv-gl" style="left:' + LN + '%"></i><i class="wv-gm"></i></div><span class="wv-gx ln" style="left:' + LN + '%">' + m[1] + '</span>';
    var bd = hd.querySelector(":scope > .say-bd"); hd.insertBefore(g, bd || null);
    var set = function(){ var f = g.querySelector(".wv-gf"), mk = g.querySelector(".wv-gm"), nw = g.querySelector(".now"); if (f) f.style.width = pos + "%"; if (mk) mk.style.left = pos + "%"; if (nw) nw.style.left = Math.max(6, Math.min(94, pos)) + "%"; };
    if (CALM) set(); else requestAnimationFrame(function(){ requestAnimationFrame(set); });
  }

  /* ③ 지수 칸 흐름 선 */
  var COL = {"코스피": "kospi", "코스닥": "kosdaq", "S&P": "sp500", "나스닥": "nasdaq"}, HIST = null, histP = null;
  function hist(){
    if (histP) return histP;
    histP = fetch("archive/mb/market/history.csv?" + Math.floor(Date.now() / 1800000)).then(function(r){ if (!r.ok) throw 0; return r.text(); }).then(function(txt){
      var rows = txt.trim().split(/\r?\n/), head = rows[0].split(","), out = {};
      head.forEach(function(h){ out[h] = []; });
      /* 12/27 사용자 「이거 30일 차트야?」 — history.csv 는 달력 날짜(주말·휴일은 앞 값 그대로)라 「30일」이 실제론 22거래일쯤이었음 → 토·일 줄과 앞 값과 똑같은 줄은 빼서 거래일만 남김 */
      for (var i = 1; i < rows.length; i++) { var c = rows[i].split(","), wd = new Date(c[0] + "T00:00:00Z").getUTCDay(); if (wd === 0 || wd === 6) continue;
        for (var j = 1; j < head.length; j++) { var v = parseFloat(c[j]), a = out[head[j]]; if (isFinite(v) && v > 0 && a[a.length - 1] !== v) a.push(v); } }
      HIST = out; return out;
    }).catch(function(){ histP = null; return null; });
    return histP;
  }
  /* 12/27 타일 차트를 「석 달(60거래일) + 그 시장이 실제로 보는 기준선(50일선·200일선)」으로 — 아래 큰 카드가 「50일선까지 1.0%」라고 말하는데 차트는 30일 값만 보여 주던 것을 같은 말로 맞춤.
     자료: archive/mb/market/bear.json markets[].meet.lines[0].hist = [종가, 기준선] 60거래일(서버가 매일 계산). 없으면(코스닥 등) history.csv 거래일 60개 · 선 없이. */
  var BEARL = null, bearP = null, BK = {kospi: "kospi", kosdaq: "kosdaq", sp500: "sp500", nasdaq: "nasdaq"};
  function bearL(){
    if (bearP) return bearP;
    bearP = fetch("archive/mb/market/bear.json?" + Math.floor(Date.now() / 1800000)).then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(o){
      var m = {}; ((o && o.markets) || []).forEach(function(x){ var l = x && x.meet && x.meet.lines && x.meet.lines[0]; if (x && x.key && l && l.hist && l.hist.length >= 20 && l.n) m[x.key] = {n: l.n, h: l.hist}; });
      BEARL = m; return m; }).catch(function(){ BEARL = {}; return BEARL; });
    return bearP;
  }
  function spark(vals, up, line){
    var all = line ? vals.concat(line) : vals, n = vals.length, lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), sp = (hi - lo) || 1, Wd = 100, Ht = 40, pts = [], d2 = "";
    if (line) for (var q = 0; q < line.length; q++) d2 += (q ? " L" : "M") + ((q / (line.length - 1)) * 95).toFixed(2) + " " + (5 + (1 - (line[q] - lo) / sp) * (Ht - 12)).toFixed(2);
    for (var i = 0; i < n; i++) pts.push([(i / (n - 1)) * 95, 5 + (1 - (vals[i] - lo) / sp) * (Ht - 12)]);
    var d = "M" + pts[0][0].toFixed(2) + " " + pts[0][1].toFixed(2);
    for (var k = 1; k < n; k++) { var a = pts[k - 1], b = pts[k], mx = (a[0] + b[0]) / 2; d += " C" + mx.toFixed(2) + " " + a[1].toFixed(2) + " " + mx.toFixed(2) + " " + b[1].toFixed(2) + " " + b[0].toFixed(2) + " " + b[1].toFixed(2); }
    var c = up ? "var(--up,#d42a38)" : "var(--down,#1b64da)", id = "wvg" + (up ? "u" : "d");
    return {svg: '<svg class="wv-sp" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (up ? "#f04452" : "#3182f6") + '" stop-opacity=".30"/><stop offset="1" stop-color="' + (up ? "#f04452" : "#3182f6") + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="ar" d="' + d + ' L95 40 L0 40 Z" fill="url(#' + id + ')"/>' + (d2 ? '<path class="l2" d="' + d2 + '"/>' : '') + '<path class="ln" d="' + d + '" style="stroke:' + c + '"/></svg>', y: pts[n - 1][1], c: c};
  }
  function tiles(){
    var list = D.querySelectorAll("#main .say-ts > div"); if (!list.length) return;
    if (!HIST) { hist().then(function(h){ if (h) later(); }); return; }
    if (!BEARL) { bearL().then(function(){ later(); }); return; }
    for (var i = 0; i < list.length; i++) {
      var el = list[i], sm = el.querySelector("small"), b = el.querySelector("b"); if (!sm || !b) continue;
      var name = String(sm.textContent || ""), col = null; for (var k in COL) if (name.indexOf(k) >= 0) { col = COL[k]; break; }
      var arr = col && HIST[col], BL = col && BEARL[BK[col]], line = null; if (!BL && (!arr || arr.length < 12)) continue;
      var vals = BL ? BL.h.slice(-60).map(function(x){ return x[0]; }) : arr.slice(-60); if (BL) line = BL.h.slice(-60).map(function(x){ return x[1]; });
      if (vals.some(function(v){ return !(v > 0); }) || (line && line.some(function(v){ return !(v > 0); }))) { line = null; if (!arr || arr.length < 12) continue; vals = arr.slice(-60); }
      var up = b.classList.contains("up") || (!b.classList.contains("dn") && vals[vals.length - 1] >= vals[vals.length - 2]);
      var sig = col + ":" + vals.length + ":" + vals[vals.length - 1] + ":" + up + ":" + (line ? line[line.length - 1] : "");
      if (el.getAttribute("data-wvs") === sig && el.querySelector(".wv-sp")) continue;
      [].forEach.call(el.querySelectorAll(".wv-sp,.wv-cap,.wv-end"), function(x){ x.remove(); });
      var s = spark(vals, up, line); el.classList.add("wv-t"); el.setAttribute("data-wvs", sig);
      el.insertAdjacentHTML("beforeend", '<i class="wv-cap" aria-hidden="true">' + (vals.length >= 55 ? "최근 석 달" : "최근 " + vals.length + "거래일") + (line ? ' · <u></u>' + BL.n + '일선' : '') + '</i>' + s.svg);
      var sv = el.querySelector(".wv-sp"), dot = D.createElement("i"); dot.className = "wv-end"; dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = "left:95%;margin:0 0 0 -4px;bottom:" + Math.max(0, 26 + (40 - s.y) / 40 * 46 - 4).toFixed(1) + "px;background:" + s.c + ";--wvc:" + (up ? "rgba(240,68,82,.55)" : "rgba(49,130,246,.55)");
      el.appendChild(dot);
    }
  }


  /* ⑥ 시장 맨 위 카드 — 빛 + 오른 곳·내린 곳 비율 띠(칩 숫자 그대로) */
  function mkt(){
    var c = D.querySelector("#mk24 .mk-card.mk-top"); if (!c) return; watch(c);
    if (!c.querySelector(":scope > .wv-bg")) { var bg = D.createElement("i"); bg.className = "wv-bg"; bg.setAttribute("aria-hidden", "true"); bg.innerHTML = "<u></u><i class='a'></i><i class='b'></i><i class='c'></i>"; c.insertBefore(bg, c.firstChild); }
    var ch = c.querySelector(".mk-ch"); if (!ch) return;
    var ub = ch.querySelector("span.up b"), db = ch.querySelector("span.dn b"), u = ub ? parseInt(ub.textContent, 10) : NaN, d = db ? parseInt(db.textContent, 10) : NaN, br = c.querySelector(":scope > .wv-br");
    if (!(u >= 0) || !(d >= 0) || u + d === 0) { if (br) br.remove(); return; }
    var sig = u + ":" + d; if (br && br.getAttribute("data-s") === sig) return; if (br) br.remove();
    br = D.createElement("div"); br.className = "wv-br"; br.setAttribute("data-s", sig); br.setAttribute("aria-hidden", "true"); br.innerHTML = '<i class="u"></i><i class="d"></i>';
    c.insertBefore(br, ch);
    var set = function(){ var a = br.children; a[0].style.flexBasis = (u / (u + d) * 100) + "%"; a[1].style.flexBasis = (d / (u + d) * 100) + "%"; };
    if (CALM) set(); else requestAnimationFrame(function(){ requestAnimationFrame(set); });
  }

  /* ④ 등락 숫자 올라오기 — 처음 본 글자만 · 끝나면 원래 글자 그대로 */
  var seen = {};
  function count(){
    if (CALM) return;
    var list = D.querySelectorAll("#main .say-ts b,#main .mg-kv>div>b,#mk24 .mk-top .mk-ch b");
    for (var i = 0; i < list.length; i++) (function(b){
      if (b.children.length) return; var raw = b.textContent, m = /^([+−-]?)(\d+(?:\.\d+)?)(%|개|곳)?$/.exec(raw.trim()); if (!m || seen[raw] || b.__wv) return; var sfx = m[3] || "";
      seen[raw] = 1; b.__wv = 1;
      var to = parseFloat(m[2]), dec = (m[2].split(".")[1] || "").length, t0 = 0, dur = 750;
      function step(ts){ if (!t0) t0 = ts; if (!b.isConnected) return; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        if (p >= 1) { b.textContent = raw; b.__wv = 0; return; } b.textContent = m[1] + (to * e).toFixed(dec) + sfx; requestAnimationFrame(step); }
      requestAnimationFrame(step);
    })(list[i]);
  }

  function big(){ var l = D.querySelectorAll('#main .mg-kv>div>b:not(.wv-n)'); for (var i = 0; i < l.length; i++) if (String(l[i].textContent || '').trim().length <= 8) l[i].classList.add('wv-n'); }

  /* ⑱ 파란 큰 단추 찾기 — 배경이 파랑 한 색이고 폭 120·높이 40 넘는 단추만 */
  var BLUE = {"rgb(49, 130, 246)": 1, "rgb(37, 99, 235)": 1, "rgb(47, 111, 223)": 1, "rgb(47, 111, 228)": 1, "rgb(27, 100, 218)": 1, "rgb(36, 104, 224)": 1, "rgb(59, 125, 221)": 1};
  function pri(){
    var l = D.querySelectorAll("#main button:not(.wv-pri):not([data-wvp]),#sheet button:not(.wv-pri):not([data-wvp])"), n = 0;
    for (var i = 0; i < l.length && n < 500; i++) { var b = l[i]; n++; b.setAttribute("data-wvp", "1");
      if (b.offsetWidth < 120 || b.offsetHeight < 40) continue;
      var cs = getComputedStyle(b); var m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(cs.backgroundColor), blue = BLUE[cs.backgroundColor] || (m && +m[3] >= 200 && +m[1] <= 70 && +m[2] >= 85 && +m[2] <= 150);
      if (blue && cs.backgroundImage === "none") b.classList.add("wv-pri"); }
  }

  /* ㉕ 주문서 「담는 곳 · 쉬는 곳」 → 칩 (글은 그대로 두고 보이는 모양만 · 못 읽으면 원래대로) */
  function chips(){
    var l = D.querySelectorAll("#main .pb-or .pb-ol.keep");
    for (var i = 0; i < l.length; i++) {
      var p = l[i], sp = p.querySelector(":scope > span"); if (!sp) continue;
      var sig = sp.textContent, old = p.querySelector(":scope > .wv-cg");
      if (old && old.getAttribute("data-s") === sig) continue; if (old) old.remove(); p.classList.remove("wv-on");
      var rows = [], ok = true, cur = null;
      [].forEach.call(sp.childNodes, function(n){
        if (n.nodeType === 1 && n.tagName === "B") { cur = {k: n.textContent.trim(), v: ""}; rows.push(cur); }
        else if (n.nodeType === 1 && n.tagName === "BR") { cur = null; }
        else if (n.nodeType === 3) { if (cur) cur.v += n.nodeValue; else if (n.nodeValue.trim()) ok = false; }
        else ok = false;
      });
      if (!ok || !rows.length) continue;
      var g = D.createElement("div"); g.className = "wv-cg"; g.setAttribute("data-s", sig); g.setAttribute("aria-hidden", "true");
      for (var r = 0; r < rows.length && ok; r++) {
        var items = rows[r].v.split("·").map(function(x){ return x.trim(); }).filter(Boolean); if (!items.length || items.some(function(x){ return x.length > 14; })) { ok = false; break; }
        var b = D.createElement("b"); b.textContent = rows[r].k; var d = D.createElement("div"); if (/담/.test(rows[r].k)) d.className = "in";
        items.forEach(function(t){ var c = D.createElement("span"), m = /^(.*?)\s+(\d+(?:\.\d+)?%)$/.exec(t); if (m) { c.appendChild(D.createTextNode(m[1])); var e = D.createElement("em"); e.textContent = m[2]; c.appendChild(e); } else c.textContent = t; d.appendChild(c); });
        g.appendChild(b); g.appendChild(d);
      }
      if (!ok) continue;
      p.appendChild(g); p.classList.add("wv-on");
    }
  }

  /* ㉗ 읽은 만큼 선 — 머리줄 아래 가는 선(머리줄은 원래부터 내려가면 숨고 올리면 나옴 · 그 장치는 건드리지 않음) */
  (function(){
    var prog = null, tk = false;
    function on(){ tk = false; var hd = D.querySelector("header"); if (!hd) return;
      if (!prog) { prog = D.createElement("i"); prog.id = "wvprog"; prog.setAttribute("aria-hidden", "true"); hd.appendChild(prog); }
      var y = W.pageYOffset || H.scrollTop || 0, max = Math.max(1, H.scrollHeight - W.innerHeight); prog.style.transform = "scaleX(" + Math.max(0, Math.min(1, y / max)).toFixed(4) + ")"; }
    W.addEventListener("scroll", function(){ if (!tk) { tk = true; requestAnimationFrame(on); } }, {passive: true});
  })();

  /* ㉛ 옆으로 밀어 옆 탭으로(위 작은 탭: 13곳 ↔ 시황 ↔ 시장 흐름 ↔ 피드 …) — 옆으로 미는 줄·그림·창 안에서는 안 함 · 화면 가장자리(아이폰 뒤로 가기)는 건드리지 않음 */
  (function(){
    var x0 = 0, y0 = 0, t0 = 0, okS = false;
    function blocked(t){
      for (var n = t; n && n !== D.body && n !== H; n = n.parentNode) {
        if (n.nodeType !== 1) continue; var tag = n.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "CANVAS" || tag === "svg" || tag === "SVG" || tag === "HEADER" || tag === "NAV") return true;
        if (n.id === "main") continue;
        var cs = getComputedStyle(n); if (cs.position === "fixed") return true;
        if ((cs.overflowX === "auto" || cs.overflowX === "scroll") && n.scrollWidth > n.clientWidth + 4) return true;
      }
      return false;
    }
    D.addEventListener("touchstart", function(e){ okS = false; if (e.touches.length !== 1) return; var t = e.touches[0];
      if (t.clientX < 30 || t.clientX > W.innerWidth - 30) return; if (D.body.classList.contains("sheet-open")) return; if (blocked(e.target)) return;
      x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); okS = true; }, {passive: true});
    D.addEventListener("touchend", function(e){ if (!okS) return; okS = false; var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - x0, dy = t.clientY - y0; if (Date.now() - t0 > 600 || Math.abs(dx) < 84 || Math.abs(dx) < Math.abs(dy) * 2.6) return;
      var sel = W.getSelection && String(W.getSelection()); if (sel) return;
      var tabs = D.getElementById("tabs"); if (!tabs || tabs.classList.contains("none")) return;
      var list = [].slice.call(tabs.querySelectorAll(".tab:not(.tab-lab)")), i = -1; for (var k = 0; k < list.length; k++) if (list[k].classList.contains("on")) i = k;
      if (i < 0) return; var to = list[i + (dx < 0 ? 1 : -1)]; if (!to) return;
      try { to.click(); } catch(x) {} }, {passive: true});
    D.addEventListener("touchcancel", function(){ okS = false; }, {passive: true});
  })();

  /* ㉙ 시장 한 장 창 — 맨 위에서 아래로 밀면 따라 내려오고 110px 넘기면 닫힘(✕ 를 누른 것과 같음) */
  (function(){
    var sh = null, y0 = 0, dy = 0, live = false;
    D.addEventListener("touchstart", function(e){ live = false; var b = e.target && e.target.closest && e.target.closest("#mk24sh .mk-shb"); if (!b || e.touches.length !== 1 || b.scrollTop > 0) return; sh = b; y0 = e.touches[0].clientY; dy = 0; live = true; }, {passive: true});
    D.addEventListener("touchmove", function(e){ if (!live || !sh) return; dy = e.touches[0].clientY - y0;
      if (dy <= 0 || sh.scrollTop > 0) { if (dy < -6) live = false; sh.style.transition = ""; sh.style.transform = ""; return; }
      sh.style.transition = "none"; sh.style.transform = "translateY(" + Math.round(dy * 0.9) + "px)"; }, {passive: true});
    function end(){ if (!live || !sh) return; live = false; var b = sh; b.style.transition = "";
      if (dy > 110) { var x = D.querySelector("#mk24sh [data-mk24x]"); b.style.transform = ""; if (x) try { x.click(); } catch(er) {} }
      else b.style.transform = ""; }
    D.addEventListener("touchend", end, {passive: true}); D.addEventListener("touchcancel", end, {passive: true});
  })();

  /* ㉜ 자리 잡을 때까지 가렸다 한 번에 */
  (function(){
    var tmr = 0, cap = 0, seq = 0, firstOn = false;
    function sig(m){ var s = m.scrollHeight + "|" + m.children.length, c = m.children; for (var i = 0; i < c.length && i < 6; i++) s += "|" + c[i].offsetTop + ":" + c[i].offsetHeight; return s; }
    var NEED = {mkt: "#mk24 .mk-top", home: "#sayhero .say-head", "": "#sayhero .say-head", market: "#mktoc"};
    /* ⚡ 12/31 14차 — 탭을 옮겨 올 때도: 시황은 맨 위 칩 줄(📄 리포트 PDF …)·채점 한 줄이 본문보다 늦게 끼어들어 카드를 두 번 밀어냈음 → 그 칩 줄이 올 때까지(길어야 1.5초) 가렸다 한 번에 */
    var TABNEED = {market: "#mktoc", mkt: "#mk24 .mk-top", port: "#main .vd-in"};      /* 포트: 🧭 오늘의 결론 상자가 늦게 맨 위에 끼어들던 것 */      /* 13곳: 맨 위 카드가 오기 전에 아래 칸(왜 움직였나·규칙 통장)이 한순간 맨 위에 보였다 다시 가려지던 것 */      /* 처음 열 때 그 화면의 맨 위 칸이 올 때까지(늦게 끼어드는 칸) */
    function need(){ var k = (location.hash || "").slice(1).split("~")[0], q = NEED[k]; return !q || !!D.querySelector(q); }
    function ready(m){ if (!m.children.length) return false; if (m.querySelector(":scope > .wow-sk")) return false; var t = m.textContent || ""; return t.replace(/\s+/g, "").length > 12; }
    function reveal(){ clearInterval(tmr); clearTimeout(cap); tmr = 0; cap = 0; firstOn = false; var k = D.getElementById("wvsk"); if (k) k.remove(); if (!H.classList.contains("wv-mask")) return;
      H.classList.remove("wv-mask"); H.classList.add("wv-rev"); setTimeout(function(){ H.classList.remove("wv-rev"); }, 260); }
    function mask(maxMs, first, sel){
      var m = D.getElementById("main"); if (!m || W.__wvNoMask) return; try { if (localStorage.getItem("wv_nomask") === "1") return; } catch(e) {} if (H.classList.contains("g1216on")) return;      // 지난 화면 먼저 보여 주는 중이면 그쪽에 맡김
      if (firstOn && !first) return;                                   // 처음 열기 가림이 도는 중이면(앱이 켜지며 스스로 화면을 옮김) 짧은 가림으로 바꾸지 않음
      if (first) { firstOn = true;                                     // 처음 열 때만: 빈 화면 대신 회색 뼈대(앱이 원래 쓰던 모양)
        try { if (!D.getElementById("wvsk")) { var k = D.createElement("div"); k.id = "wvsk"; k.setAttribute("aria-hidden", "true"); k.innerHTML = '<div class="wow-sk tall"></div><div class="wow-sk"></div><div class="wow-sk"></div>'; var hd = D.querySelector("header"); k.style.top = ((hd ? hd.getBoundingClientRect().bottom : 60) + 4) + "px"; D.body.appendChild(k); } } catch(e) {} }
      var my = ++seq, last = "", same = 0, t0 = Date.now();
      clearInterval(tmr); clearTimeout(cap); H.classList.remove("wv-rev"); H.classList.add("wv-mask");
      cap = setTimeout(reveal, maxMs);
      tmr = setInterval(function(){ if (my !== seq) return; var s; try { s = ready(m) ? sig(m) : ""; } catch(e) { return reveal(); }
        var fly = 0; try { fly = W.__wvNet && W.__wvNet.p > 0 ? 1 : 0; } catch(e) {}      /* 받는 중인 자료가 있으면 더 기다림(index.html 맨 위 __wvNet · 그래도 정한 시간 넘으면 보여 줌) */
        if (s && s === last && !fly && (sel ? !!D.querySelector(sel) : (!first || need()))) { same += 35; if (same >= (first ? 210 : 140) && Date.now() - t0 >= 120) reveal(); } else { same = 0; last = s; } }, 35);
    }
    W.__wvMask = mask;
    try { if (performance.now() < 5000 && D.readyState !== "complete") var k0 = (location.hash || "").slice(1).split("~")[0]; mask(NEED[k0] ? 3000 : 2000, true); } catch(e) {}
    var wrapped = false;
    function wrap(){ if (wrapped || typeof W.go !== "function") return; var g0 = W.go; if (g0.__wvm) return; wrapped = true;
      var g1 = function(k){ try { var now = W.curKey ? W.curKey() : W.cur; if (!D.body.classList.contains("sheet-open") && !(k && k === now)) { if (TABNEED[k]) mask(1500, false, TABNEED[k]); else mask(400); } } catch(e) {} return g0.apply(this, arguments); }; /* 같은 화면을 다시 누른 건 가리지 않음 */ g1.__wvm = 1; W.go = g1; }
    wrap(); if (!wrapped) W.addEventListener("load", wrap);
    W.addEventListener("popstate", function(){ try { if (!D.body.classList.contains("sheet-open") && !D.querySelector("#mk24sh.on,#gsq,#gdq")) mask(400); } catch(e) {} });
    W.addEventListener("pageshow", function(e){ if (e && e.persisted) reveal(); });
  })();
  var st = 0;
  function run(){ st = 0; try { hero(); } catch(e) {} try { mkt(); } catch(e) {} try { tiles(); } catch(e) {} try { big(); } catch(e) {} try { chips(); } catch(e) {} try { pri(); } catch(e) {} try { count(); } catch(e) {} }
  function later(){ if (!st) st = setTimeout(run, 60); }
  function boot(){
    later();
    try { new MutationObserver(function(ms){ for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t && t.nodeType === 1 && t.closest && t.closest(".wv-g,.wv-sp,.wv-bg,.wv-br,.wv-cg,.ez-ic[data-wvi]")) continue; later(); return; } }).observe(D.getElementById("main") || D.body, {childList: true, subtree: true}); } catch(e) {}
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot); else boot();
})();
