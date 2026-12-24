/* 🧒 꼬마 안내원 (10/22 사용자: 둘째 아들을 닮은 3D 캐릭터로 앱 각 카테고리 설명 — Kling 영상 대신 비용 0원 안내 카드)
   · 머리 「CH Investing」 옆 작은 얼굴 버튼 하나 → 누르면 지금 보고 있는 묶음(🧒 12/8: 오늘·시장·종목·제안서·상품·연구실)을 말풍선으로 설명
   · 처음 보는 묶음에선 얼굴 버튼에 작은 링이 한 번만 반짝 — 한 번 열면 조용히
   · 앱을 처음 연 사람에게만 인사 카드 한 번 (다시 안 뜸)
   · 대사는 아래 SAY 만 고치면 됨 (화면이 바뀌어도 다시 찍을 필요 없음) */
(function(){
  var IMG = "img/guide.jpg?v=1", BODY = "img/guide_body.jpg?v=1";
  // 🎨 10/22 Canva 로 만든 꼬마 자세 · 🧒 12/8 아래 탭이 오늘·시장·종목·제안서·상품 + 🔬 연구실로 바뀐 것에 맞춤
  var POSE = {intro: "img/kid_wave.jpg?v=1", home: "img/kid_thumb.jpg?v=1", mkt: "img/kid_globe.jpg?v=1", stock: "img/kid_detect.jpg?v=1", prop: "img/kid_tablet.jpg?v=1", prod: "img/kid_gift.jpg?v=1",
              lab: "img/kid_think.jpg?v=1", inv: "img/kid_piggy.jpg?v=1", sig: "img/kid_detect.jpg?v=1", tax: "img/kid_piggy.jpg?v=1"};
  // 10/23 사용자 「꼬마 여러 표정을 적재적소에」 — 조이(Joey) 표정: 기쁨(kid_joy) · 우산(kid_umb, 조심·내림) · 엄지(kid_thumb) · 손인사(kid_wave) · 지구본(kid_globe) · 저금통(kid_piggy) · 놀람(guide_src)
  var FACE = {joy: "img/kid_joy.jpg?v=1", umb: "img/kid_umb.jpg?v=1", thumb: "img/kid_thumb.jpg?v=1", wow: "img/guide_src.jpg?v=1", think: "img/kid_think.jpg?v=1", detect: "img/kid_detect.jpg?v=1", night: "img/kid_night.jpg?v=1", worry: "img/kid_worry.jpg?v=1", tablet: "img/kid_tablet.jpg?v=1", gift: "img/kid_gift.jpg?v=1", piggy: "img/kid_piggy.jpg?v=1", globe: "img/kid_globe.jpg?v=1"};
  function faceFor(L){ var t = (L || []).join(" ");     // 말 내용으로 표정 고르기
    if (/급락|폭락|큰 손실|폭풍/.test(t)) return FACE.worry;
    if (/⚠️|주의|조심|못 미|미달|아직 검증|무리|이르|손실|내림|빠진|급락/.test(t)) return FACE.umb;
    if (/🎁|새 기능|새로 나|업데이트|배지/.test(t)) return FACE.gift;
    if (/🏆|이김|적중|확인됨|✅|앞섬/.test(t)) return FACE.joy;
    if (/추정|검증 중|확률/.test(t)) return FACE.think;
    return null; }
  var MKPOSE = {prob: FACE.think, cup: FACE.detect, gap: FACE.detect, screen: FACE.detect, feed: FACE.tablet, mkt: FACE.globe, stk: FACE.detect, onepager: FACE.detect, flow: FACE.detect,
                sigall: FACE.detect, send: FACE.tablet, diag: FACE.tablet, lab: FACE.think, tax: FACE.piggy, port: FACE.piggy, divc: FACE.piggy};
  // 🧒 12/8 사용자 「그동안 바뀐 게 많아서 조이 설명이 각 화면에 맞게 들어가 있는지 체크하고 수정」 — 묶음 = 아래 탭(nav2.js GROUPS) 그대로
  //   화면 열쇠는 curKey() (오늘 화면 안의 🌐 한눈에(mkt)·👀 오늘 종목(stk) 칸도 따로 잡음)
  var GRP = {home: "home", mkt: "mkt", market: "mkt", sector: "mkt", feed: "mkt",
             stk: "stock", onepager: "stock", flow: "stock",
             prop: "prop", send: "prop", diag: "prop",
             bond: "prod", fund: "prod", els: "prod", divc: "prod",
             lab: "lab", port: "inv", score: "inv",
             sigall: "sig", screen: "sig", sigmore: "sig", whale: "sig", cup: "sig", gap: "sig", prob: "sig", accum: "sig", danta: "sig",
             luck: "luck", saju: "luck", tarot: "luck", lotto: "luck", tax: "tax"};
  var NAME = {intro: "👋 인사", home: "🏠 오늘", mkt: "🌐 시장", stock: "🔍 종목", prop: "📝 제안서", prod: "🛍️ 상품", lab: "🔬 연구실", inv: "💼 포트", sig: "🎯 신호", luck: "🔮 운세", tax: "🧾 세무계산기"};
  var TABS = ["home", "mkt", "stock", "prop", "prod", "lab"];   // 말풍선 아래 묶음 단추 = 아래 탭 5칸 + 연구실
  var SAY = {
    intro: ["안녕하세요! 저는 어플 안내자 조이(Joey)예요.", "아래 탭은 다섯 칸이에요 — 🏠 오늘 · 🌐 시장 · 🔍 종목 · 📝 제안서 · 🛍️ 상품.", "깊이 보는 화면(포트 · 신호 · 세무계산기 · 운세)은 🔬 연구실에 모여 있어요.", "어느 화면이든 위에 있는 제 얼굴을 누르면 그 화면을 설명해 줘요!"],
    home: ["여기는 「오늘」이에요. 바쁠 땐 여기만 봐도 돼요.", "맨 위 한 문장이 오늘 결론이에요 — 시장마다 주식을 늘릴지 · 지킬지 · 줄일지 알려 줘요.", "🧾 오늘의 주문서는 어제와 달라진 것만, 🤝 두 목소리는 길게 보는 규칙과 5일 신호가 같은 쪽인지 보여 줘요.", "🔦 오늘 딱 하나 다른 것, ☎️ 오늘 고객이 물을 질문 TOP 3도 여기 있어요.", "💰 100만원이 있다면 — 지금 규칙이면 주식 · 현금에 얼마씩인지 돈으로 보여 줘요.", "📨 고객에게 한 장을 누르면 이 화면이 그대로 그림 한 장이 돼요!", "아래 🌐 시장 13곳 · 👀 종목 줄을 누르면 자세한 칸으로 가요."],
    mkt: ["「시장」에서는 우리가 지켜보는 13곳을 한 판에 봐요.", "🌐 13곳: 오늘 시장 한 문장 → 🗺 13곳 색 지도 → 📈 달라진 것 → 🌍 왜 움직였나 → 📒 규칙 통장 순서예요.", "🌐 시황은 매일 아침 리포트, 🧭 나침반은 5개 시장과 업종 지도, 📰 피드는 블로그 · 텔레그램 글이에요.", "위 작은 탭에서 골라 보세요!"],
    stock: ["「종목」에서는 오늘 눈여겨볼 종목을 봐요.", "👀 오늘 종목: ☕ 컵 돌파 · 🪃 바닥 반등 · ⭐ 내 종목 · ⚡ 크게 움직인 대형주.", "🔍 종목 찾기는 이름 일부만 쳐도 나오고, 🧲 수급은 외국인 · 기관이 많이 산 종목이에요.", "살펴볼 후보예요. 사라는 뜻은 아니에요!"],
    prop: ["「제안서」는 고객에게 드릴 것을 만드는 곳이에요.", "📝 제안서: 투자성향 → 상품 → 금액만 넣으면 한 장 · PDF · PPT가 나와요.", "📨 고객에게 한 장: 오늘 시장 그림과 「고객이 이렇게 물으면」 답을 보내요.", "🩻 포트 진단: 고객이 가진 종목을 넣으면 쏠림 · 배당을 그림 한 장으로.", "카드 제목 옆 제 얼굴을 누르면 칸마다 자세히 알려 줘요!"],
    prod: ["「상품」에서는 지금 파는 상품을 한곳에서 비교해요.", "🏦 채권은 세후 수익률 · 만기 순서로 보고, 전망 보고서도 바로 열려요.", "📦 펀드 · 🎯 ELS(과거 재생 · 직접 설계) · 💰 배당비교도 여기 있어요.", "하루 세 번 새 정보로 바뀌어요!"],
    lab: ["「연구실」은 깊이 보고 싶을 때 오는 곳이에요.", "💼 포트 · 성적표, 🎯 신호, 🧪 버블 시계 · 계절 시계 · 닮은 장, 🧾 세무계산기, 🔮 운세가 있어요.", "지운 것 없이 다 여기 모아 뒀어요. 못 찾겠으면 🔎 메뉴 찾기!"],
    inv: ["「포트」는 아침 시황 배분표대로 투자했다면 얼마 벌었을지 보여 줘요.", "💼 기본 · ⚡ 공격 · 🎯 집중 — 뭘 얼마나 담는지 바로 보여요.", "📊 성적표에서는 앱이 한 말이 맞았는지 매일 채점해요.", "시장보다 잘했는지 늘 정직하게 비교해요!"],
    sig: ["「신호」에는 차트와 큰손이 보내는 신호가 모여요.", "🎯 신호 한눈에: 큰손 · 컵 · 갭 · 오를 확률을 한 화면에 모았어요.", "🔎 종목 찾기는 매일 아침 걸러 낸 후보, 🗂 더 보기는 채점 · 상세예요.", "성적이 확인된 신호만 ⚡ 공격 포트에 들어가요!"],
    luck: ["「운세」는 생일만 넣으면 되는 곳이에요.", "🔮 오늘의 운세는 오늘 점수랑 행운의 색을 알려 줘요.", "📜 사주 리포트는 나를 읽는 긴 리포트예요. PDF로도 받아요!", "생일은 이 휴대폰에만 저장돼요!"],
    tax: ["「세무계산기」는 항목을 고르면 필요한 칸만 나와요.", "금융소득 · 건보료, 연금 세액공제, 퇴직소득세, 연금 받을 때 세금, 해외주식 양도세, ISA까지 있어요.", "결과는 📨 연말 절세 한 장으로 고객에게 보낼 수 있어요!"]
  };
  // ⓘ 자세히 (10/22 사용자: 작은 i 설명칸에도 캐릭터 얼굴 탭) — 숫자는 바뀌기 쉬운 것(오늘 성적)은 넣지 않고, 방법·규모·한계만. 오늘 성적은 「📊 성적표」로 보냄
  //   🧒 12/8 지금 화면 기준으로 다시 씀 (오늘·시장 한눈에·오늘 종목·종목 찾기·고객에게 한 장·포트 진단·신호 한눈에·연구실·세무계산기 새로 · 나머지는 바뀐 것 반영)
  var MORE = {
    home: ["🏠 오늘은 앱 전체에서 오늘 꼭 볼 것만 뽑은 첫 화면이에요.", "맨 위 한 문장 = 오늘 결론이에요. 시장마다 주식을 늘리기 · 지키기 · 줄이기 중 무엇인지, 규칙상 주식 몫이 몇 %인지 말해요.", "이 판정은 원본 하나에서 나와서 시장 · 제안서 · 고객 한 장 어디서든 같은 말을 해요.", "🧾 오늘의 주문서: 어제와 달라진 것만 보여 줘요. 🔻 새 돈이면 시장 → 업종 → 종목 순서로 좁히고, 🪜 힘 순서는 13곳의 최근 힘 순위예요.", "🤝 두 목소리: 길게 보는 규칙과 5일 신호가 같은 쪽인지 봐요. 엇갈리면 숨기지 않고 「엇갈림」이라고 말해요.", "🔦 오늘 딱 하나 다른 것: 13곳과 환율 · 금리 · VIX · 금 · 유가 중 지난 1년에서 가장 드문 움직임 하나예요.", "☎️ 오늘 고객이 물을 질문 TOP 3: 누르면 그날 시황으로 쓴 답이 바로 열려요.", "📌 맨 위 칸들(한 문장 · 주문서 · 다른 것 · 질문)은 3월 첫 주까지 자리가 그대로예요.", "💰 100만원이 있다면: % 대신 돈으로 — 지금 규칙이면 주식 · 현금에 얼마씩인지예요.", "📨 고객에게 한 장: 이 화면 그대로 그림 한 장이 돼요. 받는 분 이름을 넣을 수 있어요.", "장중엔 한국 숫자가 실시간으로 바뀌고, 주식 몫 판정은 종가로 해요.", "⚠️ 규칙과 과거 기록을 보여 주는 자료예요. 사라 · 팔라는 뜻이 아니에요."],
    mkt: ["🌐 13곳은 우리가 지켜보는 13곳을 한 화면에 모았어요 — 코스피 · 코스닥 · S&P500 · 나스닥100 · 미 반도체(SOX) · 닛케이225 · 상해종합 · 심천성분 · 과창판50 · 창업판 · 항셍 · 항셍 H주 · 항셍테크.", "맨 위 한 문장: 다시 사는 선이나 줄이는 선까지 1% 안에 온 시장이 있으면 그 시장을 먼저 말해요.", "🌙 릴레이: 미국 → 한국 → 일본 → 중국·홍콩 순서로 지금 열린 시장에 초록 불이 켜져요.", "🗺 색 지도: 빨강은 오늘 오름, 파랑은 내림이에요. 칸 아래 막대는 규칙상 주식 몫, 점선 테두리는 선에 걸친 시장이에요. 📋 표로 바꾸면 줄을 세울 수 있어요.", "칸을 누르면 📄 그 시장 한 장이 올라와요 — 1년 그림 · 다시 사는 선 · 바닥 점검 · 센 업종과 종목.", "📨 고객에게 한 장: 색 지도를 그림으로 저장하거나 카톡으로 보낼 수 있어요.", "📈 달라진 것: 최근 주식 몫이 바뀐 시장과, 힘 순서가 닷새 전보다 오르내린 시장이에요.", "🌍 왜 움직였나: 나라를 고르면 그 나라에서 잘 나간 업종과 부진한 업종이 나와요.", "🎲 이익% = 과거에 지금과 같은 바닥 판정이던 날 사서 6개월 들고 갔을 때 이익을 본 비율이에요.", "🌤 이번 주 방향: 비슷한 자리였던 장에서 검증을 통과한 닷새 신호예요. 신호가 켜진 시장만 보여요. 주식 몫 규칙은 바꾸지 않아요.", "예전 🧮 13곳 한 판 · 🏁 선까지 경주는 아래에 접혀 있어요. 누르면 그대로 열려요.", "📒 규칙 통장: 100만원으로 「규칙대로 vs 그냥 들고 있기」를 실제 지나온 숫자로 비교해요. 규칙이 뒤진 것도 그대로 보여요.", "맨 아래 「오늘 자세히 보기」엔 🐻 하락장 계기판 · 🔦 바닥 점검표 · 🕰 버블 시계 같은 근거가 있어요.", "⚠️ 확률과 경주는 과거 기록이에요. 앞날을 약속하지 않아요."],
    market: ["🌐 시황은 매일 아침 만드는 시장 전략 리포트예요.", "미국 · 한국 전날 종가, 밤사이 뉴스, 매일 읽는 블로그 · 텔레그램 글, 매시간 도는 두뇌의 판단을 다 읽고 써요.", "「어느 나라 · 업종으로 돈이 몰리나 → 수혜 종목 · ETF → 오늘 여기 집중」 순서예요.", "⏱ 같은 시황을 30초(세 줄) · 3분(카드 5장) · 30분(풀버전) 세 길이로 볼 수 있어요.", "🪞 어제 한 말이 맞았는지 맨 위에 한 줄로 채점해요.", "⛓ 왜 움직였나 사슬: 밤사이 미국 업종 → 오늘 한국 같은 업종 → 대표 종목 · ETF 순서로 이어 보여 줘요.", "📅 이번 주 달력: FOMC · 옵션 만기 같은 날 전후, 지금과 같은 꼴이던 때 성적이에요.", "⚠️ 리포트는 판단을 돕는 자료예요. 매수 추천이 아니에요."],
    sector: ["🧭 나침반은 한국 · 미국 · 일본 · 중국 · 홍콩 5개 시장을 한 화면에 모았어요.", "오른 종목 수와 내린 종목 수, 지수 흐름, 강한 업종과 약한 업종을 보여 줘요. 장중엔 10분마다 바뀌어요.", "🗺 섹터 지도: 1개월 · 3개월 · 6개월 탭을 누르면 점이 옛 자리에서 새 자리로 미끄러져요. 축은 코스피 같은 지수보다 얼마나 더 올랐나예요.", "오른쪽 위 = 길게도 짧게도 강한 업종 · 왼쪽 위 = 약했다가 새로 뜨는 업종 · 오른쪽 아래 = 강했지만 식는 업종이에요.", "미국 장이 열리기 전엔 미국 지수 선물과 아시아 · 유럽 시장으로 미국을 미리 짐작해요."],
    feed: ["📰 피드는 매일 읽는 블로그 · 텔레그램 글과 주요 뉴스를 한곳에 모았어요.", "15분마다 새 글을 가져와요.", "📣 채널 성적표: 채널이 이름을 부른 종목을 5일 · 20일 뒤 채점해서, 어느 채널 말이 잘 맞는지 보여 줘요.", "중요한 글은 다음 날 시황 리포트와 두뇌 재료로 들어가요."],
    stk: ["👀 오늘 종목은 오늘 눈여겨볼 종목 · ⭐ 내 종목 · ⚡ 크게 움직인 대형주를 모았어요.", "☕ 컵 돌파: 컵 모양 차트를 찾는 스캐너와 눈 검사를 통과하고 최근 손잡이를 돌파한 종목이에요. 그 시장 판정이 주식을 담는 쪽일 때만 보여요.", "🪃 바닥 반등: 크게 빠졌지만 실적은 버티고, 바닥에서 거래량이 터진 종목이에요. 과거 검증을 통과한 시장만 보여요.", "⭐ 내 종목: 종목을 ★로 담아 두면 매일 등락 · 외국인 · 기관 수급 · 뉴스를 보여 줘요.", "⚡ 크게 움직인 대형주 — 왜?: 오늘 크게 오르내린 큰 종목과 그 이유예요.", "위 작은 탭의 🔍 종목 찾기는 검색 · 종목리포트, 🧲 수급은 외국인 · 기관이 많이 산 종목이에요.", "⚠️ 살펴볼 후보예요. 사라는 뜻이 아니에요."],
    onepager: ["🔍 종목 찾기는 한국 · 미국 · 일본 · 중국 · 홍콩 종목과 ETF를 이름 일부만 쳐도 찾아요.", "종목을 누르면 종목리포트가 열려요 — 차트 · 실적 · 수급 · 뉴스를 한 장에 모았어요(ETF · 중국 종목 뉴스도).", "미국 종목은 이름 밑에 티커가 붙어요. ★를 누르면 내 종목에 담겨요.", "맨 위 📨를 누르면 그 종목이 고객용 한 장이 돼요."],
    flow: ["🧲 수급은 국내 주식을 누가 사고 있는지 보여 줘요. 외국인과 기관이 하루 · 5일 · 20일 동안 많이 산 종목 순서예요.", "「덩치 대비」를 누르면 회사 크기에 비해 큰돈이 들어온 순서로 바뀌어요. 종목을 누르면 종목리포트가 열려요.", "꼭 기억하세요 — 많이 샀다고 꼭 오르진 않아요. 10년을 돌려 보니 기관이 많이 산 종목은 오히려 덜 올랐어요. 고객과 이야기할 재료로만 써요."],
    prop: ["📝 제안서는 미래에셋증권 사내 투자제안서 양식으로 만들어요.", "① 고객 투자성향 5단계를 먼저 골라요 → 성향에 맞는 상품만 열려요. 신규 고객은 「성향 모름」으로 모두 열려요.", "② 상품: 국내 주식 · 국내+해외 주식 · 개인연금 · DC · IRP · 국고채 · 미국채 · 브라질국채 · ELS — 매일 아침 시황에 맞춘 기본폼이 준비돼 있어요.", "주식 칸은 앱 「오늘」 판정(코스피 · 코스닥 따로)을 그대로 따라요. PB가 고른 종목 · ETF를 넣으면 그만큼 기본 포트에서 덜어 100%를 맞춰요.", "연금 · IRP는 매달 꺼내 쓸 금액을 넣으면 출금 계획표가 붙어요. 채권 · ELS는 회차를 직접 고를 수 있어요.", "👀 완성본 먼저 보기 · 🔁 지난번 그대로(이름만 바꿔 다시)도 있어요.", "📲 고객에게 보여 주기: 상담 자리에서 휴대폰을 건네면 고객이 큰 글씨 카드를 넘기며 금액을 직접 눌러 봐요. 🔗 동료 PB에게는 고객 이름 없이 세팅만 링크로 보내요.", "📱 한 장 · 📄 PDF · 📊 PPT(맑은 고딕, 고칠 수 있음)와 그 제안서에 맞는 📝 심의 요청서가 나와요.", "⚖️ 모든 출력물 끝에 위험고지가 들어가고, 심의필 번호를 넣으면 같이 찍혀요. 브라질국채엔 「고객 요청 때만 제안」 문구가 붙어요.", "⚠️ 고객에게 드리기 전 숫자와 상품 조건을 한 번 더 확인해 주세요."],
    send: ["📨 고객에게 한 장은 고객에게 보낼 그림을 모은 곳이에요.", "오늘 시장 한 장: 받는 분 이름을 넣으면 그 고객만을 위한 한 장이 돼요.", "💬 고객이 이렇게 물으면: 질문 25개에 그날 시황으로 답해요. 매시간 두뇌가 돌 때마다 고쳐지고, 답을 그림 한 장으로도 보내요.", "🩻 포트 진단 · 🧾 연말 절세 · 🏦 채권 전망 · 🔍 종목도 한 장으로 만들 수 있어요.", "어느 화면에서든 맨 위 📨를 누르면 그 화면이 한 장이 돼요.", "⚠️ 보내기 전에 심의필 번호를 꼭 확인해 주세요."],
    diag: ["🩻 포트 진단은 고객이 가진 종목과 금액을 넣으면 쏠림 · 나라 · 업종 · 배당 · 1년 고점 대비를 그림 한 장으로 보여 줘요.", "사모 · 비상장처럼 시세가 없는 건 「그 밖의 자산」으로 금액만 넣어요.", "🌅 「오늘 리포트 기준이면」을 누르면 오늘 아침 시황 처방을 이 포트에 대입해 봐요.", "넣은 내용은 이 휴대폰에만 저장돼요.", "⚠️ 사실만 적어요. 투자 권유가 아니에요."],
    bond: ["🏦 채권은 미래에셋증권이 지금 파는 국고채 · 미국채 · 브라질국채 · 공사채 · 회사채예요.", "세금 뗀 뒤 수익률 순으로 보여 주고, 만기 순서로도 정렬할 수 있어요.", "📄 국고채 · 미국채 · 브라질국채를 고르면 아침 시황에 맞춘 전망 보고서(한 장 · PDF)가 바로 열려요.", "브라질국채는 중개물이라 고객이 먼저 요청할 때만 제안할 수 있어요.", "하루 세 번 새 정보로 바뀌어요."],
    fund: ["📦 펀드는 미래에셋이 파는 공모펀드 약 1,800개예요.", "사모펀드(재간접) 수익률 순위, 전체 순위, 유형별로 볼 수 있어요.", "⚠️ 과거 수익률은 앞으로를 보장하지 않아요. 보수(수수료)도 같이 보세요."],
    els: ["🎯 ELS는 지금 청약 중인 ELS · ELB의 연 수익률 · 기초자산 · 구조 · 마감일을 모은 거예요.", "👯 같은 기초자산 형제: 기초자산이 같은데 이자가 다른 ELS를 나란히 놓고 왜 다른지 보여 줘요.", "🎬 과거 재생: 이 조건으로 2006년부터 매일 가입했다면 몇 번이 일찍 끝나고 몇 번이 손실이었는지 보여 줘요.", "🎛 설계: 배리어 · 낙인 · 기초자산을 손가락으로 밀어 내 ELS를 직접 짜 보고, 과거 확률이 바로 바뀌어요.", "타사 비교, 📌 담아 두기(들고 있는 ELS가 지금 어디쯤인지)도 있어요.", "⚠️ 과거 계산이에요. 미래를 보장하지 않아요."],
    divc: ["💰 배당비교는 비슷한 종목 · ETF의 배당을 나란히 보여 줘요. 먼저 몇 개 비교할지 고르고, 칸마다 이름을 넣은 뒤 「비교하기」를 눌러요.", "100만원 넣으면 1년에 얼마 받는지, 한 번에 얼마인지, 몇 월에 들어오는지 그림으로 보여 줘요.", "📨 결과를 한 장 · PDF로 만들어 고객에게 보낼 수 있고, 심의필 칸도 있어요.", "배당이 많다고 꼭 수익이 큰 건 아니에요 — 「주가+배당 1년」 줄도 같이 봐요!"],
    lab: ["🔬 연구실은 깊이 보고 싶을 때 쓰는 화면을 한곳에 모았어요. 지운 것은 없어요.", "💼 내 포트: 포트 · 성적표", "🎯 신호: 신호 한눈에 · 아침 종목 찾기 · 더 보기", "🧪 연구: 버블 시계 · 하락장 계기판 · 계절 시계 · 닮은 장 백테스트 · 신호 확률판 · 40주선 백테스트", "🧾 세금: 세무계산기 · 🔮 재미: 운세 · 사주 · 타로 · 로또 · ⚙️ 앱: 관심종목 · 보기 설정 · 알림 · 의견함", "찾는 게 안 보이면 🔎 메뉴 찾기에 비슷한 말만 쳐도 나와요."],
    port: ["💼 포트는 「아침 시황 배분표대로 투자했다면」을 매일 계산해요.", "💼 기본 = 뼈대(S&P500 반 + 나스닥 반)예요. 시장이 200일선 아래면 현금 · 금을 늘려요.", "지금처럼 「몇 년째 오른 장 + 높은 금리 + AI 버블 얘기」가 겹친 때 S&P500이 200일선 아래면, 미국 몫 절반은 바로 · 나머지 절반은 20일선 반등 날 현금으로 바꿔요. 200일선 위에서 3일 버티면 다시 다 담아요.", "⚡ 공격 = 기본에 성적이 확인된 신호(큰손 · 컵 · 갭) 종목을 조금 더해요. 종목마다 손절선이 있어요.", "🎯 집중 = 오르는 시장이라는 판단이 서면 그 시장에 몰아요. 50일선을 3일 회복해야 다시 들어가요.", "시작일은 10/2가 기본이고 날짜를 바꿀 수 있어요. 「정직」 숫자는 다음 날 진입 · 사고팔 때 비용까지 뺀 값이에요.", "🎛 포트 설계기: 비중을 밀면 과거로 다시 굴려 연 수익 · 최대 낙폭을 보여 줘요. 세금 뺀 실제 수익률, 개별 종목 · ETF 칸도 있어요.", "⚠️ 실전 기록은 아직 짧아요. 그대로 따라 하기 전에 성적표를 꼭 같이 보세요."],
    score: ["📊 성적표는 앱이 한 말이 맞았는지 한곳에서 채점하는 곳이에요.", "시황 예고, 두뇌 생각, 공격 포트 신호, 해외 상품까지 다 매겨요.", "🧪 포트 규칙 검증은 규칙을 2008~2016년에서 고르고 2017년부터 시험한 결과예요.", "🧾 시도 장부는 지금까지 시험한 규칙 조합 수예요. 많이 시험할수록 1등은 운으로도 좋아 보여서, 과거 숫자는 절반쯤 깎아서 봐요."],
    sigall: ["🎯 신호 한눈에는 큰손 · 컵 · 갭 · 오를 확률을 한 화면에 5줄씩 모았어요.", "🐋 큰손 = 수익률 좋은 미국 펀드 · 유명 투자자가 새로 산 종목 · ☕ 컵 = 컵 모양 차트 · 📈 갭 = 힘차게 뛰어 시작한 종목 · 🎲 오를 확률.", "「전체 보기」를 누르면 각 신호의 자세한 화면이 열려요.", "성적이 확인된 신호만 ⚡ 공격 포트에 들어가요."],
    prob: ["🎲 시장확률은 내일과 일주일 뒤 시장이 오를 확률이에요.", "계산법: 평소 오르는 비율(기저율)에서 출발해요. 추세 · 변동성 · 심리(공포 · 탐욕) · 자금(크레딧 · 환율) · 시장 폭 · 외국인 수급 · 옵션 만기 · 전날 미국장 같은 근거 20가지 정도를 하나씩 더해요.", "근거끼리 비슷한 말을 하는 경우가 많아서, 근거가 많아도 「서로 다른 근거 2개 정도」 몫만 믿어요.", "과거에 잘 맞힌 방법은 가중치를 올리고, 못 맞힌 방법은 내려요(매일 자동 채점).", "⚠️ 실전 방향 성적이 20건 넘게 쌓이고 55%를 넘기 전까진 「약간 ○○ 쪽」까지만 말해요. 아직 그대로 따라 사고팔긴 무리예요."],
    whale: ["🐋 큰손은 미국 큰 펀드와 유명 투자자예요.", "SEC 13F 공시로 수익률 좋은 기관 20곳 + 유명 투자자 20곳, 모두 40곳을 골라요(1년 복제 수익률 순위).", "그 40곳이 새로 사거나 크게 늘린 종목을 알려 줘요.", "🐋 원픽은 큰손 · 차트 · 수급 · 흐름 · 뉴스를 100점으로 매겨 하나 뽑은 거예요.", "⚠️ 13F는 분기가 끝나고 45일 뒤에 공개돼요. 큰손이 실제로 산 날보다 늦게 알게 돼요."],
    cup: ["☕ 컵은 컵 모양(U자로 내렸다 회복) + 손잡이(살짝 쉬었다 가기) 차트예요.", "한국 · 미국 · 일본 · 중국 · 홍콩 약 2만 종목을 매일 다 훑어요.", "컵 깊이, 기간, 손잡이 거래량 감소, 사상최고가와의 거리, 주가 강도 같은 조건을 모두 통과한 것만 남겨요.", "봇이 눈으로 한 번 더 걸러요(👁 눈 검사).", "⚠️ 컵이 보인다고 다 오르진 않아요. 손잡이를 「돌파」한 뒤가 중요하고, 성적표의 정직 숫자를 같이 보세요."],
    gap: ["📈 갭은 전날 종가보다 훌쩍 높게 시작해서 그 자리를 지키는 종목이에요.", "컵과 같은 5개 시장 약 2만 종목을 매일 훑어요.", "갭 직전에 평평하게 쉬던 박스, 신고가 돌파, 갭을 메우지 않고 지키는지로 모양 점수를 매겨요.", "우리 기록에선 4~8% 갭이 그보다 큰 갭보다 나았어요.", "⚠️ 비용과 다음 날 진입까지 뺀 「정직」 숫자가 기준(손익비 1.5)에 못 미치면 ⚠ 표시가 붙어요. 그땐 참고로만 보세요."],
    screen: ["🔎 아침 종목 찾기는 약 2만 7천 종목 중 하루 거래대금 10억 원 넘는 약 1만 2천 종목을 매일 아침 걸러요.", "거르는 기준 네 개: 🤫 조용한 돈 유입 · 🏆 섹터 1등주 · 🌱 조용한 신고가 · 🐋 큰손+임원 매수+차트(미국).", "👁 「볼 만함」을 눌러 두면, 다음 날 내 눈이 기계보다 나았는지 채점해 줘요.", "⚠️ 살펴볼 후보일 뿐, 사라는 뜻이 아니에요."],
    sigmore: ["🗂 더 보기는 있으면 좋은 자세한 자료를 모은 곳이에요.", "예고 채점, 두뇌 논지, 큰손 · 컵 · 갭 상세가 있어요.", "🤫 매집 · ⚡ 단타는 앱 화면에 없고 알림 · 기록으로만 남겨요."],
    tax: ["🧾 세무계산기는 항목을 고르면 필요한 칸만 나오고, 넣는 즉시 계산돼요.", "① 2,000만 경보기(금융소득종합과세 + 건강보험료 통합, 고배당 분리과세 비교) ② 연금계좌 세액공제 ③ 퇴직소득세(일시금 vs 연금) ④ 연금 받을 때 세금 ⑤ 해외주식 양도세 ⑥ ISA 절세.", "세법 숫자는 2026년 귀속 기준으로 법령 · 국세청 · 공단 원문과 맞춰 봤어요.", "📨 결과를 「연말 절세 한 장」으로 고객에게 보낼 수 있어요.", "⚠️ 참고용 계산이에요. 실제 신고 전엔 세무 전문가와 꼭 확인하세요."],
    luck: ["🔮 오늘의 운세는 그날의 기운(일진)과 태어난 사주를 비교해서 점수를 매겨요.", "일 · 돈 · 사람 · 몸 네 가지와 행운의 색 · 숫자 · 방향 · 좋은 시간, 투자 운세 칸까지 알려 줘요.", "이번 주 막대를 누르면 다른 날 운세도 볼 수 있어요. 가족 · 고객을 여러 명 넣어 두면 「모두의 오늘」로 한눈에 봐요.", "인터넷 · API 없이 휴대폰 안에서 계산해요. 생일은 이 휴대폰에만 저장돼요.", "⚠️ 재미로 보는 참고예요. 투자 판단의 근거가 아니에요."],
    lotto: ["🎱 로또는 1회부터 지금까지 모든 당첨 번호를 분석해요.", "솔직히 말하면, 어떤 번호든 1등 확률은 똑같아요. 과거 번호로 다음 번호는 못 맞혀요.", "대신 1~3등은 당첨자끼리 나누니까, 남들이 덜 찍는 조합이면 혼자 받을 수 있어요. 3·4등 당첨자 수로 사람들이 좋아하는 번호를 재서 덜 겹치는 조합을 만들어요.", "검증해 보니 덜 겹친다고 본 쪽이 1등을 탔을 때 평균 약 25% 더 받았어요.", "⚠️ 로또는 기대 수익이 마이너스인 놀이예요. 즐길 만큼만!"],
    tarot: ["🃏 타로는 질문을 적고 카드를 고르면, 그 질문에 맞춰 풀어 줘요.", "질문을 읽어서 투자 · 돈 · 연애 · 결혼 · 직장 · 사업 · 시험 · 건강 · 관계 · 이사 중 어떤 주제인지, 「해도 될까 · 언제 · 어떻게 · A냐 B냐」 중 무엇을 묻는지 알아내요.", "78장 카드마다 주제별 해석을 미리 써 둬서 인터넷 · API 비용 없이 바로 풀어요.", "더 깊게 보고 싶으면 「AI에 붙여 심화 해석 듣기」로 복사해 Claude · ChatGPT · Gemini 등 쓰는 AI에 붙여 넣어요. 해석 기준과 답 형식이 들어 있어 어느 AI든 비슷하게 풀어요.", "⚠️ 재미와 자기 성찰용이에요. 투자 판단의 근거가 아니에요."],
    saju: ["📜 사주 리포트는 예전 「나를 읽는 리포트」 모양 그대로예요.", "8글자 · 숨은 글자 · 관계도 · 간판 · 가장 필요한 기운 · 특별한 표시 · 다섯 기운 · 재물 · 10년 대운 · 연도별 · 올해 월별 · 배우자 · 별자리 · 생활 · 정리까지.", "만세력(절기 · 음력 · 윤달), 서머타임, 태어난 곳 경도까지 천문 계산식으로 직접 계산해요.", "📄 PDF로 저장해서 보낼 수 있어요. 더 깊은 글은 「AI에 붙여 심화판 받기」로 복사해 쓰는 AI 채팅에 붙여 넣으면 돼요(API 비용 없음).", "⚠️ 전통 이론에 따른 해석이고, 과학적 예측이 아니에요."]
  };
  var MORE_ALIAS = {accum: "sigmore", danta: "sigmore"};
  // 10/26 사용자 「조이를 탭하면 그 화면과 기능을 영상으로 설명」 — 실제 앱 화면을 찍어 만든 세로 영상(소리 없음, 자막)
  //   🧒 12/8 탭·화면 소개 영상(t_* · m_*)은 10/26~28에 찍은 옛 화면이라 지금 화면과 달라서 끔 → 글 말풍선이 먼저.
  //   카드 영상(vidmap.js)은 같은 제목의 카드가 아직 있을 때만 「▶ 영상으로 보기」 단추로 (글이 먼저 · 누를 때만 재생)
  var VID = {};
  var VIDV = "6";
  function vidOf(g, mk){ var k = mk ? "m_" + mk : "t_" + g; return VID[k] ? "vid/" + k + ".mp4?v=" + VIDV : ""; }
  // 10/26 사용자 「조이가 있는 모든 곳에 설명 영상」 — 카드 머리·접기 ⓘ·「ⓘ 설명」·「ⓘ …」 접는 칸: vidmap.js(window.VIDC, 자동 생성)에 「화면|제목」 → 파일
  function vkey(t){ return String(t || "").replace(/[\s\d·:%,.()\[\]~\-–—+/…?!「」『』()−▲▼△▽›‹]/g, "").replace(/(미국|한국|일본|중국|홍콩)시장은어느(국면|장분위기)인가/g, "").toLowerCase().slice(0, 24); }   // 10/27 고른 나라에 따라 바뀌는 부제는 빼고
  // 10/27 사용자 「조이 사진 있는 곳은 다」 — ① 이 화면에서 같은 제목 ② 다른 화면(시트·종목리포트 등)에서 같은 제목 ③ 없으면 이 화면 설명 영상(글 먼저, ▶ 로 보기)
  function vid1(title){ var m = window.VIDC; if (!m) return ""; var vk = vkey(title); if (!vk || vk === "설명") return "";   // 10/27: 제목 없는 회색 설명 줄(「설명」)이 엉뚱한 카드 영상(펀드 화면에서 ELS 설계 영상)에 붙던 것 → 화면 소개 영상으로
    var k = ckey() + "|" + vk, f = m[k];
    if (!f && vk) for (var x in m) if (x.slice(x.indexOf("|") + 1) === vk){ f = m[x]; break; }
    return f ? "vid/" + f + ".mp4?v=" + (m._v || VIDV) : ""; }
  // 🗣 10/28 쉬운 말: 제목 그대로(새로 찍은 영상) → 바꾸기 전 글(easyBack) → 낱말 되돌림(easyBackTerms) 순서로 찾음
  function vidFor(title){ var r = vid1(title); if (r) return r;
    var b = window.easyBack ? easyBack(title) : title; if (b !== title && (r = vid1(b))) return r;
    return window.easyBackTerms ? vid1(easyBackTerms(b)) : ""; }
  function vidScreen(){ var c = ckey(), k = VID["m_" + (MORE_ALIAS[c] || c)] ? "m_" + (MORE_ALIAS[c] || c) : "t_" + curGrp(); return VID[k] ? "vid/" + k + ".mp4?v=" + VIDV : ""; }
  function vidHtml(vs, wait){ return vs ? '<div class="gd-vw"><video class="gd-v" src="' + vs + '" muted playsinline preload="metadata" controls disablepictureinpicture></video></div>' : ""; }   // 🎨 11/04: 자동 재생 안 함(56MB) — ▶ 누를 때만
  var MORE_NAME = {home: "🏠 오늘", mkt: "🌐 13곳", market: "🌐 시황", sector: "🧭 나침반", stk: "👀 오늘 종목", onepager: "🔍 종목 찾기", flow: "🧲 수급", prop: "📝 제안서", send: "📨 고객에게 한 장", diag: "🩻 포트 진단",
                   divc: "💰 배당비교", lab: "🔬 연구실", sigall: "🎯 신호 한눈에", tax: "🧾 세무계산기", prob: "🎲 시장확률", port: "💼 포트", score: "📊 성적표", whale: "🐋 큰손", cup: "☕ 컵", gap: "📈 갭", screen: "🔎 아침 종목 찾기", sigmore: "🗂 더 보기", bond: "🏦 채권", fund: "📦 펀드", els: "🎯 ELS", feed: "📰 피드", luck: "🔮 오늘의 운세", saju: "📜 사주 리포트", tarot: "🃏 타로", lotto: "🎱 로또"};
  function ls(k, v){ try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch(x) { return null; } }
  function seen(){ return ls("gd_seen") || {}; }
  function mark(g){ var s = seen(); s[g] = 1; ls("gd_seen", s); }
  function ckey(){ try { if (window.curKey) return curKey() || "home"; } catch(x) {} return (typeof cur !== "undefined" && cur) || (window.store && store.tab) || "home"; }   // 🧒 12/8 오늘 화면 안 🌐 한눈에(mkt)·👀 오늘 종목(stk) 칸도 따로
  function curGrp(){ return GRP[ckey()] || "home"; }

  var css = document.createElement("style");
  css.textContent =
    "#gdbtn{width:28px;height:28px;padding:0;margin:0 0 0 8px;border:1.5px solid var(--line);border-radius:50%;background:#f3e6d6 url(" + IMG + ") center/cover no-repeat;cursor:pointer;position:relative;flex:none;vertical-align:middle}" +
    "#gdbtn.new:after{content:'';position:absolute;inset:-5px;border-radius:50%;border:2px solid var(--acc);animation:gdring 1.6s ease-out 3}" +
    "@keyframes gdring{0%{opacity:.9;transform:scale(.85)}100%{opacity:0;transform:scale(1.35)}}" +
    "#gdq{position:fixed;inset:0;z-index:9998;background:rgba(5,8,14,.55);display:flex;align-items:flex-end;justify-content:center;animation:gdfade .2s ease}" +
    "@keyframes gdfade{from{opacity:0}to{opacity:1}}" +
    "#gdq .gd-sh{width:100%;max-width:560px;background:var(--panel);border:1px solid var(--line);border-bottom:0;border-radius:22px 22px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 14px);animation:gdup .28s cubic-bezier(.2,.8,.2,1)}" +
    "@keyframes gdup{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}" +
    "#gdq .gd-row{display:flex;gap:12px;align-items:flex-end}" +
    "#gdq .gd-kid{width:104px;height:170px;flex:none;border-radius:16px;background:#f3e6d6 url(" + BODY + ") center top/cover no-repeat;animation:gdhop 2.4s ease-in-out infinite}" +
    "@keyframes gdhop{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}" +
    "#gdq .gd-bub{flex:1;min-height:150px;background:var(--panel2);border:1px solid var(--line);border-radius:16px 16px 16px 4px;padding:12px 14px;font-size:15px;line-height:1.55;color:var(--text)}" +
    "#gdq .gd-t{font-size:12.5px;color:var(--sub);margin-bottom:6px}" +
    "#gdq .gd-l{opacity:0;transform:translateY(4px);transition:opacity .35s,transform .35s;margin:0 0 5px}" +
    "#gdq .gd-l.on{opacity:1;transform:none}" +
    "#gdq .gd-ft{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;align-items:center}" +
    "#gdq .gd-ft button{border:1px solid var(--line);background:var(--panel2);color:var(--sub);border-radius:999px;padding:5px 10px;font:inherit;font-size:12.5px;cursor:pointer}" +
    "#gdq .gd-ft button.on{color:var(--text);border-color:var(--acc)}" +
    "#gdq .gd-x{margin-left:auto;color:var(--text)!important}" +
    "#gdq .gd-vw{display:flex;justify-content:center}" +
    ".tz-kid,.tz-pk{cursor:pointer;-webkit-tap-highlight-color:transparent}.tz-kid:active,.tz-pk:active{transform:scale(.96)}#gdq .gd-txt .gd-kid{cursor:pointer}" +
    "#gdq .gd-v{display:block;height:min(66vh,820px);max-width:100%;aspect-ratio:9/16;border-radius:16px;background:#e9eefb;object-fit:contain}" +
    "#gdq .gd-hasv .gd-row{display:none}#gdq .gd-hasv.gd-txt .gd-row{display:flex}#gdq .gd-hasv.gd-txt .gd-vw{display:none}" +
    "#gdq .gd-more .gd-bub{max-height:52vh;overflow-y:auto;font-size:14.5px}#gdq .gd-more .gd-kid{width:84px;height:138px}" +
    "#main > .hero.gd-on h1:after{content:'';display:inline-block;width:28px;height:28px;margin-left:6px;vertical-align:-3px;border-radius:50%;border:1.5px solid var(--line);background:#f3e6d6 url(" + IMG + ") center/cover no-repeat}" +
    ".gd-i{display:inline-block;width:15px;height:15px;border-radius:50%;vertical-align:-2px;margin:0 1px;background:#f3e6d6 url(" + IMG + ") center/cover no-repeat;box-shadow:0 0 0 1px var(--line);font-style:normal}" +
    // 10/22 사용자 「작은 꼬마 잘 안 눌러져」 — 카드 머리 꼬마는 진짜 요소(.gd-b)로 크게(26px) + 보이지 않는 누르는 칸을 사방 12px 넓힘
    "h3.tt-h:after,.mk-lab.tt-h:after,h3.tt-h.tt-on:after,.mk-lab.tt-h.tt-on:after{content:none!important;display:none!important}" +
    ".gd-b{display:inline-block;flex:none;width:26px;height:26px;margin-left:6px;border-radius:50%;vertical-align:-6px;background:#f3e6d6 url(" + IMG + ") center/cover no-repeat;box-shadow:0 0 0 1.5px var(--line);position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".gd-b:after,.gd-i:after{content:'';position:absolute;inset:-12px;border-radius:50%}" +
    ".gd-i{position:relative;width:18px!important;height:18px!important;vertical-align:-4px!important}" +
    ".gd-b:active,.gd-i:active{transform:scale(.9)}" +
    ":root:not(.td-off) .td-n::before{content:''!important;width:14px;height:14px;top:3px!important;border-radius:50%;background:#f3e6d6 url(" + IMG + ") center/cover no-repeat}" +
    "@media (prefers-reduced-motion:reduce){#gdq .gd-kid,#gdbtn.new:after{animation:none}}";
  document.head.appendChild(css);

  var timer = null;
  function open(g){
    close();
    var q = document.createElement("div"); q.id = "gdq";
    var mk = g.indexOf("more:") === 0 ? g.slice(5) : null; if (mk) mk = MORE_ALIAS[mk] || mk;
    var L = mk ? (MORE[mk] || SAY.home) : (SAY[g] || SAY.home);
    var pz = mk ? (MKPOSE[mk] || faceFor((MORE[mk] || []).slice(-1)) || POSE[GRP[mk] || ""]) : POSE[g];
    var vs = vidOf(g, mk) || vidOf(curGrp()); var fb = "";   // 🧒 12/8 옛 인사 영상(c_home_5)도 옛 화면이라 글로
    q.innerHTML = '<div class="gd-sh' + (mk ? ' gd-more' : '') + (vs ? ' gd-hasv' : '') + '" role="dialog" aria-label="안내자 조이">' +
      (vs ? '<div class="gd-vw"><video class="gd-v" src="' + vs + '" muted playsinline preload="metadata" controls disablepictureinpicture></video></div>' : '') +
      '<div class="gd-row"><div class="gd-kid" aria-hidden="true"' + (pz ? ' style="background-image:url(' + pz + ')"' : '') + '></div><div class="gd-bub"><div class="gd-t">' + (mk ? (MORE_NAME[mk] || "") + ' 자세히' : NAME[g] + ' 설명') + '</div>' +
      L.map(function(s){ return '<p class="gd-l">' + s + '</p>'; }).join("") + '</div></div><div class="gd-ft">' +
      (mk ? '' : TABS.map(function(k){ return '<button data-g="' + k + '"' + (k === g || (k === "lab" && /^(inv|sig|luck|tax)$/.test(g)) ? ' class="on"' : '') + '>' + NAME[k] + '</button>'; }).join("")) +
      (vs ? '<button class="gd-tx">📝 글로 보기</button>' : fb ? '<button class="gd-tx">▶ 이 화면 영상</button>' : '') + '<button class="gd-x">닫기</button></div></div>';
    document.body.appendChild(q);
    var ps = q.querySelectorAll(".gd-l"), i = 0;
    function next(){ if (i < ps.length) ps[i++].classList.add("on"); if (i >= ps.length) { clearInterval(timer); timer = null; } }
    var sh = q.querySelector(".gd-sh"), vv = q.querySelector(".gd-v");
    if (vv && fb){ vv.onerror = function(){ var t = q.querySelector(".gd-tx"); if (t) t.remove(); sh.classList.remove("gd-hasv", "gd-txt"); }; }
    else if (vv){ var pp = vv.play && vv.play(); if (pp && pp.catch) pp.catch(function(){}); vv.onerror = function(){ sh.classList.remove("gd-hasv"); var t = q.querySelector(".gd-tx"); if (t) t.remove(); }; }
    if (!vs) { next(); timer = setInterval(next, mk ? 750 : 1100); }
    q.onclick = function(e){
      var b = e.target.closest && e.target.closest("button");
      if (e.target === q || (b && b.classList.contains("gd-x"))) return close();
      if (b && b.dataset.g) return open(b.dataset.g);
      if (vv && e.target.closest && e.target.closest(".gd-kid") && sh.classList.contains("gd-txt")){ b = q.querySelector(".gd-tx"); }   // 말풍선 옆 조이 그림 → 영상으로
      if (b && b.classList.contains("gd-tx")){                                   // 영상 ↔ 글
        var toTxt = sh.classList.toggle("gd-txt"); b.textContent = toTxt ? "▶ 영상으로 보기" : "📝 글로 보기";
        if (toTxt){ if (vv) vv.pause(); while (i < ps.length) next(); } else if (vv){ var p2 = vv.play(); if (p2 && p2.catch) p2.catch(function(){}); }
        return;
      }
      if (timer) { while (i < ps.length) next(); }      // 말풍선을 누르면 남은 줄을 한 번에
    };
    if (g !== "intro" && !mk) { mark(g); var bt = document.getElementById("gdbtn"); if (bt) bt.classList.remove("new"); }
  }
  function close(){ if (timer) { clearInterval(timer); timer = null; } var q = document.getElementById("gdq"); if (q) { var v = q.querySelector("video"); if (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch(x) {} } q.remove(); } }
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") close(); });
  // ── 10/22 사용자 「세세한 곳들도 다 꼬마 설명으로」 — 앱 곳곳의 ⓘ(카드 머리·회색 설명 줄·「ⓘ 설명」·정직 칩 같은 풍선 도움말·「ⓘ 이 화면은?」)
  //    → 글자 ⓘ 는 꼬마 얼굴로 바꾸고, 누르면 그 설명을 꼬마 말풍선으로. 그래프 위 점 도움말(svg)은 손가락으로 훑는 것이라 그대로 둠
  function esc(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function plain(h){ var d = document.createElement("div"); d.innerHTML = String(h || "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li)>/gi, "\n"); return d.textContent || ""; }
  function paras(t){ return String(t || "").replace(/ⓘ/g, "").split(/\n+/).map(function(x){ return x.replace(/\s+/g, " ").trim(); }).filter(function(x){ return x; }); }
  function say(title, L, foot, face){
    if (!L || !L.length) return;
    close();
    var q = document.createElement("div"); q.id = "gdq";
    var fb = vidFor(title), vs = "";   // 🧒 12/8 카드 영상은 옛 화면일 수 있어 글이 먼저 · ▶ 누를 때만
    q.innerHTML = '<div class="gd-sh gd-more' + (vs || fb ? ' gd-hasv' : '') + (fb ? ' gd-txt' : '') + '" role="dialog" aria-label="안내자 조이">' + vidHtml(vs || fb, !!fb) + '<div class="gd-row"><div class="gd-kid" aria-hidden="true" style="background-image:url(' + (face || faceFor(L) || BODY) + ')"></div><div class="gd-bub"><div class="gd-t">' + esc(title || "설명") + '</div>' +
      L.slice(0, 14).map(function(x){ return '<p class="gd-l">' + esc(x) + '</p>'; }).join("") + '</div></div><div class="gd-ft">' + (foot || "") + (vs ? '<button class="gd-tx">📝 글로 보기</button>' : fb ? '<button class="gd-tx">▶ 영상으로 보기</button>' : '') + '<button class="gd-x">닫기</button></div></div>';
    document.body.appendChild(q);
    var ps = q.querySelectorAll(".gd-l"), i = 0;
    function next(){ if (i < ps.length) ps[i++].classList.add("on"); if (i >= ps.length) { clearInterval(timer); timer = null; } }
    var sh = q.querySelector(".gd-sh"), vv = q.querySelector(".gd-v");
    if (vv && fb){ vv.onerror = function(){ var t = q.querySelector(".gd-tx"); if (t) t.remove(); sh.classList.remove("gd-hasv", "gd-txt"); }; }
    else if (vv){ var pp = vv.play && vv.play(); if (pp && pp.catch) pp.catch(function(){}); vv.onerror = function(){ sh.classList.remove("gd-hasv"); var t = q.querySelector(".gd-tx"); if (t) t.remove(); if (!timer && i < ps.length){ next(); timer = setInterval(next, 450); } }; }
    if (!vs) { next(); timer = setInterval(next, 450); }
    q.onclick = function(e){
      var b = e.target.closest && e.target.closest("button");
      if (vv && e.target.closest && e.target.closest(".gd-kid") && sh.classList.contains("gd-txt")){ b = q.querySelector(".gd-tx"); }   // 말풍선 옆 조이 그림 → 영상으로
      if (b && b.dataset.goto){ setTimeout(close, 0); return; }          // 「관련 화면」 → 앱의 원래 이동 처리에 맡김
      if (e.target === q || (b && b.classList.contains("gd-x"))) return close();
      if (b && b.classList.contains("gd-tx")){                                   // 영상 ↔ 글
        var toTxt = sh.classList.toggle("gd-txt"); b.textContent = toTxt ? "▶ 영상으로 보기" : "📝 글로 보기";
        if (toTxt){ if (vv) vv.pause(); while (i < ps.length) next(); } else if (vv){ var p2 = vv.play(); if (p2 && p2.catch) p2.catch(function(){}); }
        return;
      }
      if (timer) { while (i < ps.length) next(); }
    };
  }
  window.gdSay = say;
  // 10/27 사용자 「조이 사진 있는 곳은 다 탭하면 영상」 — 오늘 탭 날씨판 꼬마(.tz-kid) · 세 컷 만화 꼬마(.tz-pk) · 첫 화면 꼬마(#kidsplash)
  var KIDX = {
    hero: ["🌤 오늘 날씨판", ["맨 위 날씨판은 오늘 시장을 날씨로 보여 줘요.", "크게 오르면 ☀️ 맑음, 조금 오르면 🌤, 제자리면 ☁️ 흐림, 내리면 🌧 비, 크게 내리면 ⛈ 폭풍이에요.", "큰 숫자는 지금 가장 중요한 숫자 하나예요.", "날씨판을 누르면 시장 탭으로 가요. 카드를 길게 누르면 제가 한 줄씩 요약해 줘요!"]],
    comic: ["🎞 그날 팔았다면?", ["2000년 이후 같은 급락일들을 되짚은 세 컷 만화예요.", "① 깜짝 놀라 팔고 싶어지는 순간 · ② 그날 팔았다면 놓친 몫 · ③ 반대로 더 샀다면 120거래일 뒤 평균.", "과거 평균일 뿐, 앞으로를 약속하지는 않아요."]]
  };
  window.addEventListener("click", function(ev){
    var t = ev.target; if (!t.closest || t.closest("#gdq")) return;
    var k = t.closest(".tz-kid") ? "hero" : t.closest(".tz-pk") ? "comic" : null; if (!k) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    say(KIDX[k][0], KIDX[k][1], "", k === "comic" ? "img/guide_src.jpg?v=1" : null);
  }, true);
  (function(){ var sp = document.getElementById("kidsplash"); if (!sp) return;
    sp.addEventListener("click", function(){ setTimeout(function(){ if (!document.getElementById("gdq")) { ls("gd_intro", 1); open("intro"); } }, 480); }); })();
  function titleOf(el){
    var c = el.closest && (el.closest(".fold") || el.closest("section.card") || el.closest(".card"));
    var h = c && c.querySelector("h3, .fold-h, .mk-lab, summary");
    var t = h ? (h.innerText || h.textContent || "") : "";
    return t.replace(/ⓘ|▴|▾|▸|▼|▲|접기|펼치기/g, "").replace(/\s+/g, " ").trim().slice(0, 40) || ((MORE_NAME[ckey()] || "") + " 안내").trim() || "설명";
  }
  function inGuide(t){ return t.closest && t.closest("#gdq"); }
  // ① 풍선 도움말(data-tip) — 그래프(svg) 밖의 칩·줄만
  function tipEl(t){ var x = t.closest && t.closest("[data-tip]"); return x && !x.closest("svg") && !inGuide(x) && x.getAttribute("data-tip") ? x : null; }
  window.addEventListener("pointerdown", function(ev){ if (tipEl(ev.target)) ev.stopImmediatePropagation(); }, true);
  window.addEventListener("click", function(ev){
    var t = ev.target; if (!t.closest || inGuide(t)) return;
    var x = tipEl(t);
    if (x && !t.closest("a,input,select,textarea,[data-goto],[data-op]")){
      ev.stopImmediatePropagation(); ev.preventDefault();
      var lab = (x.innerText || x.textContent || "").replace(/ⓘ/g, "").replace(/\s+/g, " ").trim();
      return say(lab && lab.length <= 30 ? lab : titleOf(x), paras(plain(x.getAttribute("data-tip"))));
    }
    // ② 회색 설명 줄(ⓘ 첫 마디…) — 펼치는 대신 꼬마가 읽어 줌
    var n = t.closest(".td-n");
    if (n && !document.documentElement.classList.contains("td-off") && !t.closest("a,button")){
      ev.stopImmediatePropagation(); return say(titleOf(n), paras(n.innerText || n.textContent));
    }
    // ③ 「ⓘ 설명」 단추(나침반)
    var nb = t.closest(".nt-b");
    if (nb){ var nt = nb.nextElementSibling; ev.stopImmediatePropagation(); return say(titleOf(nb), paras(nt ? (nt.innerText || nt.textContent) : "")); }
    // ④ 「ⓘ 이 화면은? / 포트 4개, 뭐가 달라요?」 같은 접는 칸
    var sm = t.closest("summary");
    if (sm && sm.querySelector(".gd-i") && !t.closest("a,button")){
      var d = sm.parentNode; ev.preventDefault(); ev.stopImmediatePropagation();
      var body = [].filter.call(d.children, function(c){ return c !== sm; }).map(function(c){ return c.innerText || c.textContent; }).join("\n");
      return say((sm.innerText || sm.textContent).replace(/ⓘ|눌러서 열고 닫기/g, "").replace(/\s+/g, " ").trim(), paras(body));
    }
    // ⑤ 카드 머리 ⓘ(nav2 의 「이 카드는」 칸) — 칸이 만들어지면 그 내용을 꼬마 말풍선으로 옮기고 칸은 닫음
    var hh = t.closest("h3.tt-h, .mk-lab.tt-h") || (t.closest(".tt-i") && t.closest(".fold-h"));
    if (hh && !t.closest("a,input,select,label,textarea,[data-op],[data-goto]") && (t.closest(".tt-i") || !t.closest("button"))){
      setTimeout(function(){
        var bx = hh.nextElementSibling; if (!bx || !bx.classList.contains("tt-x")) return;
        bx.hidden = true; hh.classList.remove("tt-on");
        var L = [], w = bx.querySelector(".ttx-what"), em = bx.querySelector(".ttx-h em");
        if (em && em.textContent.trim()) L.push(em.textContent.trim());
        if (w && w.textContent.trim() && (!em || w.textContent.trim() !== em.textContent.trim())) L.push(w.textContent.trim());
        [].forEach.call(bx.querySelectorAll(".ttx-n > :not(small)"), function(p){ L = L.concat(paras(p.innerText || p.textContent)); });
        var go = [].map.call(bx.querySelectorAll(".ttx-l"), function(b){ return '<button data-goto="' + esc(b.dataset.goto) + '">' + esc(b.textContent) + '</button>'; }).join("");
        var b0 = bx.querySelector(".ttx-h b");
        say((b0 && b0.textContent.trim()) || titleOf(hh), L, go);
      }, 0);
    }
  }, true);
  // 글자 ⓘ → 꼬마 얼굴 (새로 그려질 때마다 · 잠깐 모았다가 한 번에)
  var swT = null;
  function swap(){
    swT = null;
    [].forEach.call(document.querySelectorAll("h3.tt-h, .mk-lab.tt-h"), function(h){
      if (h.querySelector(":scope > .gd-b")) return;
      var b = document.createElement("i"); b.className = "gd-b"; b.setAttribute("aria-label", "조이 설명"); h.appendChild(b);
    });
    [document.getElementById("main"), document.getElementById("sheet")].forEach(function(root){
      if (!root) return;
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: function(x){ var p = x.parentNode;
        return p && !/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName) && x.nodeValue.indexOf("ⓘ") >= 0 && !(p.closest && (p.closest("svg") || p.closest("#gdq"))) ? 1 : 3; }}), L = [], x;
      while ((x = w.nextNode())) L.push(x);
      L.forEach(function(tn){
        var parts = tn.nodeValue.split("ⓘ"), f = document.createDocumentFragment();
        parts.forEach(function(s, k){ if (k){ var i = document.createElement("i"); i.className = "gd-i"; i.setAttribute("aria-label", "조이 설명"); f.appendChild(i); } if (s) f.appendChild(document.createTextNode(s)); });
        tn.parentNode.replaceChild(f, tn);
      });
    });
  }
  new MutationObserver(function(){ if (!swT) swT = setTimeout(swap, 250); }).observe(document.documentElement, {childList: true, subtree: true, characterData: true});

  // 탭 머리(제목·꼬마 얼굴)를 누르면 소개 글 대신 바로 꼬마 설명 (nav2 의 소개 글 펼치기보다 먼저 잡음)
  document.addEventListener("click", function(ev){
    var h = ev.target.closest && ev.target.closest("#main > .hero.gd-on"); if (!h || ev.target.closest("button,a")) return;
    var k = ckey(); if (!(MORE[k] || MORE_ALIAS[k])) return;
    ev.stopImmediatePropagation(); ev.stopPropagation(); open("more:" + k);
  }, true);

  function addBtn(){
    var brand = document.querySelector("header .top .brand"); if (!brand) return;
    var b = document.getElementById("gdbtn");
    if (!b){
      b = document.createElement("button"); b.id = "gdbtn"; b.setAttribute("aria-label", "안내자 조이 — 이 화면 설명");
      b.onclick = function(e){ e.stopPropagation(); open(curGrp()); };
      brand.parentNode.insertBefore(b, brand.nextSibling);
    }
    b.classList.toggle("new", !seen()[curGrp()]);
    // 10/22 사용자 「i 를 꼬마 얼굴로, 누르면 바로 꼬마 설명」 — 설명이 있는 탭은 머리에 표시만 달아 둠
    var h = document.querySelector("#main > .hero"), k = ckey();
    if (h) h.classList.toggle("gd-on", !!(MORE[k] || MORE_ALIAS[k]));
  }
  // 탭을 옮길 때마다 링 상태만 다시 (go 를 감쌈)
  function hook(){
    if (typeof window.go !== "function" || window.go.__gd) return;
    var g0 = window.go;
    window.go = function(){ var r = g0.apply(this, arguments); try { addBtn(); } catch(x) {} return r; };
    window.go.__gd = 1;
  }
  function init(){
    addBtn(); hook();
    if (!ls("gd_intro") && !/[?&]embed=1/.test(location.search)) setTimeout(function(){ if (document.getElementById("gdq") || ls("gd_intro") || document.getElementById("wowob")) return; ls("gd_intro", 1); open("intro"); }, 2900);   // 🎨 11/04: wow.js 3장 안내가 대신   // 인사 화면(2초) 뒤
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  setTimeout(function(){ addBtn(); hook(); }, 900);
  window.gdOpen = open;
})();
