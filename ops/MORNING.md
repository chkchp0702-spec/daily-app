# 📰 매일 아침 시황리포트 — 실행 설명서 (11/27~ 오라클 서버 구조)
> 예약 작업 「매일 아침 시황리포트」가 이 파일을 읽고 그대로 한다. Claude 가 사용자(PB) 요청으로 11/27 에 옮겨 적음(예전 예약 작업 글 + 바뀐 자리). 고칠 땐 이 파일만 고치면 됨.

오늘 아침 시황리포트를 만들어 서버에 올리고 대시보드를 갱신한다. 질문하지 말고 끝까지 진행한다(사용자는 자고 있거나 이동 중일 수 있음). 모든 답변은 한국어. **목표는 단 하나 — 포트 수익률 개선, 시장을 이기는 포트.**

## ★ 일하는 자리 (가장 먼저)
- 계산 공장 market-strategy-report 는 11/24 GitHub 에 막혀 **오라클 서버(https://168-110-49-71.sslip.io/)** 에서 돈다. 이 세션은 서버에 셸로 못 닿는다(WebFetch 로 작은 상태 파일만 읽을 수 있음). market-strategy-report 는 clone·fetch 하지 않는다.
- **읽기** = daily-app `archive/mb/`(서버 파일을 같은 경로로 받아 둔 것 · 아래 `$M`). **새로 받게 하려면** `gh api -X POST repos/chkchp0702-spec/daily-app/actions/workflows/live.yml/dispatches -f ref=main` → 3~4분 뒤 `git pull`(`$M/_pulled.json` 의 at 확인).
- **쓰기** = daily-app `inbox/msr/_morning/` 에 서버와 같은 경로로 파일을 놓고 `inbox/msr/_morning/manifest.json` 을 **새 id** 로 써서 push → 서버가 1~2분 안에 가져감. manifest: `{"id": "YYYYMMDD-HHMM-n", "files": [...], "jobs": [{"name": ..., "args": {...}}], "fcbase": [[...], ...]}`.
  - 서버가 받는 파일: `data/YYYY-MM-DD.json` · `ledger/ledger.json` · `reviews/*.md|json` · `feeds/used.json` · `brain/**` · `RULES.md` (그 밖은 무시).
  - 켤 수 있는 작업: `review`(args only=weekly|monthly) · `morning-pre`(섹터·집중·킥 후보 다시) · `morning-build`(args day=data/YYYY-MM-DD.json · only=rerank|force|rerank-force) · `bear-fast` · `fetch`.
  - 결과: WebFetch 로 https://168-110-49-71.sslip.io/inbox_status_morning.json (id·push·applied·jobs·**verify**(검산 출력)·**fcbase**(기저율 출력)) · https://168-110-49-71.sslip.io/jobs_history.txt (작업 끝난 기록) · https://168-110-49-71.sslip.io/joblog/morning-build.txt (마지막 로그 150줄). WebFetch 에는 「글자 그대로 돌려 달라」고 시킨다.
  - `inbox/msr/` 의 다른 칸(맨 위 = 두뇌, `_bt`, `_misc`)은 건드리지 않는다. `git add` 는 `inbox/msr/_morning` 만.
- 이 세션에서 **돌리지 않는 것**(서버가 함): pip install · python -m src.* 전부 · playwright · 저장소 push. 서버 06:15 `fetch`(포트·킥·집중 포트·섹터·집중) 와 06:24 `morning-pre`(섹터·집중·킥 후보)가 아침마다 스스로 돈다.

## 📰 12/28 「어떤 아침 리포트보다 뛰어나게」 — 바꿔치기 15 (사용자 「오키 그럼 다 진행」 · 매 회차 · 아래 12/23 절·3~4번 옛 문장과 다르면 이 절이 먼저)
원칙 셋: ① **얹지 않고 바꾼다** — 새 줄 하나가 들어가면 옛 줄 하나가 나간다(글자 수는 12/24 판보다 늘지 않게) ② 1쪽만 읽어도 결론이 끝난다 ③ 쉬어 가는 날은 짧게 쓴다(억지로 채우지 않음). 쪽 수(8→4쪽)·그림·열지도는 서버 틀을 고친 뒤 — 지금은 **글만**.

**0. 글 쓰기 전에 한 번** (sparse-checkout 에 `/tools/morning_gate.py /archive/x/trend.json /archive/x/live_ix.json` 추가): daily-app 루트에서 `python3 tools/morning_gate.py` → 🚦 등급 재료 · 📏 놀람 크기 · 🎯 정상 범위 · 🎵 주도주 차트 · 🔁 두 곳 대조가 나온다. 아래 1~8의 숫자는 **이 출력 그대로**(지어내지 않음 · 「자료 없음」이면 그 줄을 쓰지 않음).

1. **🚦 오늘의 등급** — one_liner 맨 앞 · decision.badges[0] 맨 앞 · summary.decision_line 맨 앞 · kakao.lines 첫 줄에 **같은 낱말**로. (🟢/🔴 는 이미 상승장 판정에 쓰므로 등급은 아래 세 기호만.)
   - `🚨 움직이는 날` = 오늘 리포트로 💼 포트나 13곳 중 어느 시장의 주식 몫이 **실제로 바뀜**(say.json·ledger 기준).
   - `👀 지켜보는 날` = 몫은 그대로지만 ㉠ 어느 시장이 바뀌는 선까지 1% 안 ㉡ 오늘·오늘 밤 큰 일정(FOMC·CPI·PCE·고용·대형 실적) ㉢ 평소의 2배 넘게 움직인 것이 있음 — 셋 중 하나. 무엇 때문인지 한 구절을 붙인다(「👀 지켜보는 날 — S&P 200일선 2일째」).
   - `☕ 쉬어 가는 날` = 위 어느 것도 아님. 이날은 「오늘은 30초면 됩니다」로 시작하고 story.lead 두 문장 · counter 1개 · quotes 0~1개 · focus.why 한 문장으로 **짧게**.
2. **📰 1쪽 = 신문 1면**: one_liner 첫 줄은 등급 + 제목 하나(숫자 2개까지 · 「·」로 세 가지를 잇지 않음). 둘째 줄 「고객께:」 한 문장은 그대로. decision.reasons 는 4줄 → **3줄**(① 오늘 할 일/안 할 일 ② 규칙이 지켜 준 것·놓친 것 ③ 포트 성적·지수 몫 한 목소리).
3. **📺 연속극** — story.lead 를 네 마디로: 「**지난 줄거리:** (어제 리포트 킥·결론을 12자 안) → **오늘:** 무슨 일·왜(한 문장) → **그래서:** (한 문장) → **다음 회:** 판가름 나는 날짜와 선·일정(한 구절)」. 12/23 절 6번의 「무슨 일→왜→그래서」를 이것으로 바꿈. 어제와 줄거리가 안 바뀌었으면 「지난 줄거리 그대로 — n일째」.
4. **🗣 남들 말 vs 우리 말** — counter 첫 줄을 이것으로 바꾼다(반론은 3개 → 2개): 「<b>남들 말:</b> (어젯밤~오늘 아침 피드·증권사·기사 **3곳 이상**이 같은 방향으로 한 말 한 구절 · 출처 이름) <b>우리 말:</b> (우리 규칙·숫자가 같게/다르게 보는 점 한 구절)」. 재료 = 🧠 brain/log 의 「🗣 남들 말」 줄 · 📰 피드 · 웹. 3곳이 안 모이면 「남들 말: 오늘은 한목소리 없음」이라고 쓴다(지어내지 않음). 일부러 다르게 말하려 하지 말 것 — 같으면 「같은 생각」.
5. **📏 놀람 크기** — kpis[].change 끝에 평소의 1.5배 이상일 때만 「(평소의 n배)」. 2배 이상인 것은 one_liner 나 kick 에 반드시 나와야 한다. 2배 넘는 게 없으면 story.lead 「오늘」에 「밤사이 평소 범위 안」 한 구절.
6. **🎯 오늘의 정상 범위** — story.korea 첫 줄(규칙 줄 다음)에 한 줄: 「오늘 정상 범위: 코스피 a~b(±x%) · 오늘 밤 S&P c~d(±y%) — 이 밖으로 나가면 그게 뉴스」. 코스피는 옵션 값이 아니라 최근 20일 실제 흔들림이라는 걸 「(최근 20일 기준)」으로 밝힌다. 대신 story.korea 의 다른 줄 하나를 뺀다.
7. **🎵 주도주 차트** — leaders.korea 를 순위표 말투로(최대 3줄): 「🇺🇸 1위 ○○(티커) ▲n · 2위 … NEW」 「🇰🇷 추세 1위 ○○ 계속 n일째/NEW」 + 돈이 들어오는 다른 나라 한 줄. ▲▼·NEW 는 morning_gate 출력 그대로(NEW = 10위 밖에서 5위 안으로 · 또는 어제 리포트에 없던 이름). leaders.short 도 「1위 ○○ ▲n」 꼴. 쉬는 시장 「(참고만)」·「담기」 금지는 그대로.
8. **💬 오늘 고객이 물을 질문 3개** — qa.items 1·2번을 **오늘 뉴스에서 나올 질문**으로 새로 쓰고(3번 고정 질문은 그대로), 세 답 모두 **첫 두 문장만 읽어도 답이 끝나게**. story.korea 마지막 줄을 「오늘 많이 물을 질문: ① … ② … ③ 한국 반도체」로 바꾼다.
9. **🏷 근거 딱지** — kick.so · leaders.so · story.lead 의 「그래서」 · decision.reasons 첫 줄 끝에 셋 중 하나: `〔검증〕`(RULES·p70.json 에서 통과한 규칙·숫자) · `〔지켜봄〕`(그림자 채점 중·표본 부족) · `〔의견〕`(해설·전략가 말). 헷갈리면 낮은 쪽을 붙인다.
10. **🔁 숫자 두 곳 대조** — morning_gate 「두 곳 대조」에 ⚠ 가 뜬 값(코스피·코스닥·삼성전자·SK하이닉스·S&P500·나스닥)은 날짜·장중 여부를 따져 맞는 쪽을 쓰고 basis 에 기준을 적는다. 두 곳이 같은 날짜인데 0.3% 넘게 다르면 웹에서 한 번 더 확인하고, 못 가리면 범위로 쓴다(틀린 종가 하나가 리포트 전체 믿음을 깎는다 — 12/23 삼성전자·하이닉스).
11. **🕳 빠진 것 검사** — 「보내기 1(검산)」 **전에** `python3 tools/morning_gate.py inbox/msr/_morning/data/YYYY-MM-DD.json`. 🕳 줄(평소의 2배 넘게 움직인 것 · 미국 5일 순위 3위 안 · 하루 ±3% · 나라별 추세 1위 · 중국·홍콩 지수 ±2%)이 나오면 leaders.korea·kpis·story 중 맞는 자리에 **한 구절**로 넣거나, 뺄 이유가 있으면 missing 에 「○○ 뺌 — 이유」. 🕳 0 이 될 때까지(최대 2번). 마지막 답변에 「🕳 빠진 것 a → 0」 한 줄.
12. **🗞 새 틀(np1228 · 12/28 10:39 서버 반영 — 12/29 아침판부터)** ※ 새 틀이 정상 범위·질문 3개를 스스로 그리므로 위 6번의 story.korea 「오늘 정상 범위」 줄과 8번의 「오늘 많이 물을 질문」 줄은 **쓰지 않는다**(qa 1·2번을 오늘 질문으로 새로 쓰는 것은 그대로). — 전체본이 **4쪽**(① 신문 1면 ② 🎵 돈의 길 ③ 📺 무슨 일 ④ 💼 포트·규칙), `☕ 쉬어 가는 날`은 **2쪽**(①+④). 서버가 등급을 one_liner 맨 앞 기호(🚨/👀/☕)에서 읽으니 **기호를 꼭 맨 앞에**. 틀이 알아서 그리는 것(글로 다시 쓰지 말 것): 🗺 13곳 열지도(하루·1주·1달·주식 몫·다음에 바뀌는 때) · 🎯 정상 범위 · 📏 놀람 크기 · 🎵 미국 5일 힘 순위 · 🏁 선까지 거리 · 살아 있는 조건만.
    - 글이 들어가는 자리: 1면 제목 = one_liner 첫 줄(등급 낱말 뒤) · 「고객께 한 문장」 = one_liner 둘째 줄 · 🖼 오늘의 그림 = kick(title·rows/lines·so) · 🧭 오늘 할 일 = decision.badges + reasons **앞 3줄** · 🗣 남들 말 vs 우리 말 = counter 첫 줄(「남들 말」 낱말이 있어야 그 칸에 들어감) · 3쪽 = story·schedule(앞 5줄)·qa 앞 3개(답은 앞 두 문장만 실림)·counter 나머지 2개·duel.
    - 새 틀에서 안 나가는 칸(써도 안 보임 → 짧게만): quotes · triangle · scenario_desc · outside_today · candidates_signal · scorecard_today · yesterday_grades(요약본에만).
    - 넘치면 서버가 **저절로 예전 8쪽 틀로** 만든다(joblog 에 「📰 새 틀 넘침 … 예전 틀로 되돌림」). 그 줄이 보이면 글을 줄여 다시 만들 필요는 없고, 마지막 답변 검산 메모에 한 줄 남긴다. 5번 「결과 받기」의 눈 확인은 ① 1면 제목·열지도 ② 주도주 차트 ③ 일정·질문 3개 ④ 배분표.
    - 아직 없는 것: 개장 10분 전 갱신판 · 삼성전자/하이닉스 수집 값 고침(두 곳 대조로 글에서 바로잡기).

## 🧊 12/23 냉정 분석 12차 — 글 쓰는 법 고침 (사용자 「다 진행해」 · 매 회차 · 아래 3~4번의 옛 문장과 다르면 이 절이 먼저)
근거: 프로젝트 문서 「🧊 냉정 분석 12차 — 아침 시황리포트 전체 점검 2026-12-23」. 숫자는 맞았지만 「그래서 뭘 하나」가 적고, 성적 나쁜 칸에 지면을 가장 많이 썼다.
1. **🧭 섹터 비율은 얼린다** (RULES 1-E 🧊): 섹터 칸 실제 비중이 0%인 동안 ledger.sector_views pct 를 바꾸지 않는다 · 배지·행동 카드에 「🧭 a→b」를 내지 않는다(→ 1쪽 머리가 「오늘은 바꿀 것 없음」이 되게). 돈이 돌아온 뒤에도 하루 예고 결과로는 안 바꾸고 5~20거래일 증거로만. 3-C 3번의 「약함 이틀·집중 사흘」 규칙은 섹터 칸에 돈이 있을 때만. ※ 12/23 아침판 예고에 걸어 둔 약속(에너지 9→7 · 필수소비재 6→7 · 반도체 0→1)은 얼리기가 먼저라 **실행하지 않고**, 12/24 판 채점 글에 「약속했던 비율 변경은 12/23 사용자 결정(얼리기)으로 하지 않음」 한 줄을 적는다.
2. **예고(볼 것 3개)** (RULES 1-F 6번): 5~10거래일짜리(fcbase 인자 끝에 `"--days","5"`) 또는 그날 밤 일정에 건 조건부 예고를 먼저 · 새 예고는 내 확률 0.60 이상일 때만 · 날짜 안 온 예고는 「보류」로 이어 냄 · if_wrong 은 「어떤 판단·해설을 접나」(섹터 비율 변경 금지). 하루짜리 0.50~0.59 예고를 세 개 늘어놓지 않는다.
3. **오늘 밤 일정 → 조건부 대응** (그날·다음 날 큰 지표·회의·실적이 있을 때 꼭): `schedule[].then` 과 `story.korea` 한 줄에 「이렇게 나오면 → 금리·선까지 거리·우리 규칙이 이렇게」를 두 갈래로 쓴다(예 「근원 PCE 0.2% 이하 → 금리 부담 덜고 S&P 200일선 시험 / 0.3% 이상 → 인상 걱정, 복귀 늦어짐」). 예상치는 archive/x/cal_week.json · 과거 빈도 숫자는 출처가 있을 때만(지어내지 않음).
4. **「규칙이 지켜 준 것·놓친 것」 한 줄** — decision.reasons 첫째나 둘째 줄에 매일: `$M/market/history.csv` 종가로 계산. 🇰🇷 코스피 = bear.json markets[kospi].analog.anchor(규칙 채택일 · 지금 2026-11-12 종가 5,342.73)부터 지수 등락 · 🇺🇸 = ledger.skeleton.cut 의 half_at(12/9)·all_at(12/17) 종가부터 S&P 등락. 피한 낙폭이면 「피함」, 놓친 반등이면 「놓침」이라고 **둘 다 그대로** 쓴다(12/23 기준: 코스피 −3.2% 피함 · S&P 절반 +0.8%·나머지 +1.7% 놓침). 💼 vs S&P 는 「+0.24%p 앞섬/뒤짐」처럼 차이로.
5. **1쪽은 PB가 그대로 읽을 수 있게**: one_liner 둘째 줄 = 「그래서 오늘 고객에게 할 말」 한 문장(은어·기호 없이). kick.so 도 고객 말투로. 💼⚡🎯🧭 를 처음 쓰는 자리엔 뜻을 붙인다(💼 기본 포트 · ⚡ 신호 종목 · 🎯 지수 집중 · 🧭 업종 의견) · 「down_all」「뼈대」 같은 안쪽 말은 리포트 글에 쓰지 않는다(「미국 주식 전부 현금」).
6. **이야기를 먼저 지킨다**: story.lead 는 「무슨 일 → 왜 → 그래서」 세 문장 · counter 3개 유지. 쪽이 넘치면 줄이는 순서 = ① kpis change 의 곁가지 숫자 ② yesterday_grades.text ③ quotes ④ focus.why → **story.lead·kick·counter 는 마지막까지 남긴다**(지금까지는 거꾸로였음). kick rows 의 text 는 18자 안(그림에서 글자 겹침 — 12/23).
7. **🎯 집중은 사실 정리**: leaders.title 이 「돈은 ○○」일 때 그 시장 주식 몫이 0%면 같은 문장에 「(규칙은 쉼 · 참고만)」을 붙인다 · leaders.so·focus.why 에 「담기·모아가기·매수」 낱말을 쓰지 않는다(「지켜볼 선」으로) · 주도라고 부르는 건 trend.json T·N 만.
8. **배분표 한 목소리**: decision.reasons 포트 줄에 「지수 몫 0% · ⚡ 신호 종목 n%(kick.json hold 합계)」를 한 문장으로 밝힌다 — 「미국 주식 0%」라고만 쓰고 배분표에 종목이 나오는 일이 없게. allocation_note 에도 같은 말.
9. **죽은 글 치우기**: scenario_desc 에 「0」 같은 빈 값을 쓰지 않는다(없으면 「새 재료 없음」) · 경우의 수 확률은 조건(conditions·jobs·금리 선)이 움직인 날만 바꾸고, 2주 넘게 그대로면 scenario_rule_note 에 「○/○부터 그대로 — 바꿀 조건: …」 · outside_today 엔 살아 있는 판정만 · candidates_signal 의 이름은 ledger.candidates 의 name 과 같게(안 맞으면 표가 빈다).
10. 서버 프로그램을 고쳐야 하는 것(쪽 틀·그림 글자 겹침·요약본 줄 잘림·끝난 조건 줄·삼성/하이닉스 수집 값·대시보드 링크)은 이 작업이 못 고친다 — 보이면 missing 에 적지 말고 마지막 답변 「검산 메모」에만 한 줄.

## 1. 준비
1. add_repo 로 chkchp0702-spec/daily-app 을 push 권한으로 붙이고 `git clone -q --depth 1 --filter=blob:none --sparse https://github.com/chkchp0702-spec/daily-app /home/claude/daily-app && git -C /home/claude/daily-app sparse-checkout set --no-cone /archive/mb/ /inbox/ /ops/ /tools/morning_gate.py /tools/ledger_guard.py /archive/x/trend.json /archive/x/live_ix.json /archive/x/live_kr.json /archive/x/live_us_pre.json /archive/x/live_us.json /archive/x/flow_kr.json /archive/x/wl_live.json`. `M=/home/claude/daily-app/archive/mb`.
2. `$M/_pulled.json` 의 at 이 30분보다 오래됐으면 위 live.yml 을 한 번 켜고 3~4분 뒤 pull. `$M/market/sectors.json`·`focus.json`·`kick_candidates.json` 이 오늘 아침 것이 아니면 manifest `{"jobs":[{"name":"morning-pre"}]}` 로 한 번 시키고(2~3분) live.yml 을 다시 켜 받는다. 그래도 낡았으면 있는 것으로 진행하고 그 사실을 적는다.
3. **$M 의 RULES.md, README.md, ledger/ledger.json, 가장 최근 data/YYYY-MM-DD.json, data/_template.json, market/latest.json, market/sectors.json, market/focus.json, market/port.json(💼 포트), market/kick.json(⚡ 킥), market/conc.json(🎯 집중·상승장 판정), feeds/my_feed_recent.json(📰 내 피드 — 최근 36시간) 을 먼저 다 읽는다.** 누적 점수·조건 카운트·20일 그림·어제 예고(forecasts)는 전부 장부에서 가져온다. 기억으로 숫자를 이어 붙이지 않는다. **RULES.md 「1-A. 킥」「1-B. 🔥 주도 섹터·테마」「1-C. 🎯 오늘의 집중」「1-D. 📰 내 피드」「1-E. 💼 포트 수익률」「1-F. 🎯 예고 규칙」「1-G. 🧠 시황 두뇌」「3. 전략가 패널(기록만)」「3-A. ⚔️ 1:1 대결」를 특히 꼼꼼히 읽는다.**
4. (조건 발동 알림 Issue 확인은 서버 구조에선 없음 — 장부 conditions 는 market/latest.json·bear.json 숫자로 직접 본다.)

## 2. 오늘 판 정하기 (한국 시간 기준)
- 한국 증시가 오늘 열리는 평일 → 아침판 `AM` (edition_label "아침판") : 미국 전날 종가 + 한국 전날 종가 + 밤사이 뉴스
- 토요일·한국 공휴일(10/9 한글날, 12/25, 1/1, 설·추석 연휴 등) → 휴장판 `HOL` ("휴장판") : 미국 마지막 마감 + 다음 한국 개장 때 받을 영향
- **일요일 → 주간판 `WK` ("주간판")**: 먼저 manifest `{"jobs":[{"name":"review","args":{"only":"weekly"}}]}` 로 서버에 회고 골격을 만들게 하고(1~2분) live.yml 을 켜 `$M/reviews/weekly_<오늘>.md/json` 을 받아 읽는다. 2쪽 「무슨 일이 있었나」는 이번 주 복기(예고 몇 개 맞혔나 — 반반은 절반으로, 공짜 확률보다 나았나, 경우의 수 확률이 왜 움직였나, 외국인 주간 합계, 10년 금리 주간 변화, **💼 포트 주간 성적 vs S&P·코스피, ⚡ 킥·🎯 집중 포트가 기본을 이겼나, 🧭 섹터 칸이 코어를 이겼나**), 성적표는 주간 집계+적중률 순위, 앞으로 볼 것은 다음 주 일정 중심. 새 뉴스가 없으면 "새로 바뀐 것 없음"이라고 솔직히 쓴다. **주간판의 🎯 집중은 「다음 주에 볼 테마」로 쓴다.**
- **매월 첫 리포트(그 달 들어 data 파일이 처음이면)**: morning-build 의 only 에 `rerank` 를 붙이고(패널 적중률 순 재정렬 — 장부 기록용), `review` 작업(only=monthly)으로 지난달 회고 골격을 만든 뒤 받아서 reviews/YYYY-MM.md 의 「왜 틀렸나」「규칙 수정」을 장부와 리포트 내용을 근거로 채워 받은편지함으로 보낸다. 고친 규칙은 RULES.md 7. 이력에 한 줄 적는다(RULES.md 도 받은편지함으로).

## 2-B. 🧠 시황 두뇌부터 읽는다
- $M 의 brain/state.json(지금 논지·확신도·지켜볼 것·포트 제안·채점표), brain/insights.md(쌓인 교훈·출처별 신뢰도), brain/log/<어제>.md·<오늘>.md 를 **다른 자료보다 먼저** 읽는다. 매시간 두뇌가 밤새 피드와 시장을 검토해 둔 결과다.
- 쓰는 법: ① 두뇌가 이미 걸러 둔 피드 글이 3-0 선별의 출발점 ② theses 는 킥·🎯 집중·「오늘의 판단」의 재료 — 그대로 베끼지 말고 오늘 아침 숫자로 다시 확인 ③ port_ideas 는 3-C 🧭 섹터 칸 점검의 첫 후보 — 채택이든 기각이든 이유를 decision.reasons 에 한 줄 ④ watch 는 「볼 것 3개」 후보(단 4번 🎯 예고 규칙을 통과해야 함).
- **어제 논지 채점**: state.json theses 마다 오늘 아침 숫자로 맞았나/틀렸나/아직을 check 에 적고 scorecard(made/right/wrong)를 누적한다. 틀린 논지는 theses 에서 빼고 insights.md 「틀린 것에서 배운 것」에 한 줄. 고친 state.json·insights.md 는 받은편지함(_morning)에 brain/ 경로로 같이 보낸다(bets 의 entry·status·res·scorecard.bets 는 손대지 않음).
- 리포트 1쪽 「오늘의 판단」 또는 3쪽에 "🧠 두뇌 채점 N/M" 한 마디를 넣는다.

## 3. 자료 찾기
- **$M/market/latest.json 이 1차 숫자다**(서버 자동 수집). 값이 null 이거나 날짜가 오래됐으면 WebSearch/WebFetch 로 찾는다. 수집치와 기사 숫자가 다르면 날짜·장중 여부를 따져 범위로 적고 그 사실을 쓴다.
- 웹에서 더 확인: 밤사이 뉴스, 주요 종목, 이번 주 일정, 전략가 발언. 네이버·텔레그램은 직접 접속이 막혀 있으니 블로그·텔레그램 글은 my_feed_recent.json 으로 읽는다. 그 밖의 웹은 Businesskorea, 아주경제, 뉴스핌, 인베스팅닷컴 한국어, TradingEconomics, Yahoo Finance, CNBC, Reuters 인용 기사 등.
- **전략가 패널 31명은 「기록만」**(리포트 쪽·요약본 줄 없음). 새 발언이 확인된 사람만 panel_today 에 넣는다. 없으면 넣지 않는다. 지어내지 않는다. James Lee(패널 31번)는 피드의 james_lee_advisors 글로 반영한다.
- 확정치가 없으면 「장중 수치」라고 적는다. 없는 숫자는 만들지 않는다.
- **📐 옵션·CTA 수급 (12/2 사용자 「이런 옵션 관련 수치랑 cta 수급 등도 시황에 잘 반영해」 — 매 회차)**: 「밤사이 미국」·킥·qa(미국·외국인 답)에 수급 한 덩어리를 넣는다 — ① CTA(추세 추종) 지난주 매매·이번 주 시나리오별 예상 매수/매도(골드만 등 출처) ② 헤지펀드 순레버리지·순매수 전환 ③ 옵션: SPY·QQQ 당일 만기 풋/콜(프리미엄), 대형주 콜 프리미엄 비중, $M/market/sentiment.json gex(딜러 감마 부호·전환선·풋 비중 — stale·날짜 확인). 재료 = 📰 피드(kimu_nim·HANAchina·YeouidoStory2 등)·사용자가 붙여 준 브리핑·웹. 출처·날짜를 붙이고 피드·기사에 없는 숫자는 쓰지 않는다. RULES 1-K 대로 **해설 재료** — 배분·판정·확률은 이 값으로 바꾸지 않는다.

## 3-0. 📰 내 피드 — 읽고, 골라서 반영
1. 지난 18시간(주간판은 있는 범위 전부 — my_feed_recent 는 36시간뿐이니 주간판은 그 한계를 적는다) 글을 출처별로 전부 읽는다.
2. **선별은 네가 판단한다.** 반영하는 글: 오늘 리포트의 킥·🎯 집중 테마·배분 조건·🧭 섹터 칸·⚡ 킥 보유 종목·볼 것 3개와 **직접 이어지는** 숫자·사실, 또는 전략가·증권사 리서치의 **새 판단**(1:1 대결 후보로도). 안 쓰는 글: 중복 속보, 근거 없는 루머·매매 자랑·광고, 오늘 이야기와 무관한 것, 원 출처 확인이 안 되는 숫자. 보통 하루 3~8개 — **리포트 결론을 바꾸거나 단단하게 만드는 것**만.
3. 쓰는 법: ① 숫자·사실은 원 출처 기사로 한 번 더 확인하고 출처를 "하나증권 김경환 텔레그램 · 10/9" 식으로 ② 전략가 판단은 패널에 있으면 panel_today, 아니면 본문에 "○○에 따르면" 한두 문장 ③ 남의 글을 길게 옮기지 않는다. 피드 글 때문에 판단이 바뀌면 decision.reasons 에 한 줄.
4. 결과를 feeds/used.json 에 쓴다: `{"date","read","items":[{"id","why"}],"skip"}` (받은편지함으로 보냄 — 앱 📰 피드 탭 「📝 오늘 시황리포트: N개 읽고 K개 반영」).

## 3-A. 🎯 오늘의 집중 + 🔥 주도 테마 (매일, 킥만큼 중요)
> 📈 12/22 추세 추종(사용자 「각 시장의 가장 강한 업종과 가장 강한 종목들의 선정이 아주 중요 · 시황·두뇌와 합심」): 주도 테마·집중을 고르기 전에 daily-app `archive/x/trend.json`(나라마다 추세 주도 업종 `lead`·한 달만 튄 곳 `bounce`·추세 주도 종목 `stk`)과 `inbox/msr/market/catch.json` 의 `lead`(두뇌 확인 한 줄)를 읽는다. **「주도」라고 부르는 건 상태 T·N(1·3개월 모두 지수보다 셈)인 업종만** — 20일만 튄 B 는 「한 달 반등」이라고 쓴다. 리포트의 나라별 「어디로 돈이 몰리나·수혜 종목」에는 그 나라 `lead[0]` 업종과 `stk` 앞 1~2종목(미국 종목은 티커)을 먼저 놓고, 앱과 다른 업종을 주도로 쓸 땐 이유를 한 줄 적는다. src 가 "heat" 면 어림이라고 알고 쓴다. 매수 추천 문장 금지는 그대로. **검증(12/22 k1222_trend · 지수 200일선 아래 장)**: 미국은 추세 업종·종목 고르기 모두 불합격(약했던 업종이 60일 뒤 더 되올랐음) · 한국은 업종 고르기 불합격, 추세 업종 안 「정배열 + 1년 고점 근처」 종목 고르기만 합격(20일 순보다 +1.5%p) · 50일선 손절은 불합격 → 「추세라서 더 오른다」고 단정하지 말고 상태(추세·한 달 반등)를 사실로 구분해 쓰는 데까지만.
> 🧺 12/23 묶음(사용자 「해봐」 · 서버 실험 k1223_basket): 한국 추세 주도 종목은 한 종목이 아니라 **5개 묶음(업종당 2개까지 · 같은 비중)** 으로 적는다 — 과거 60거래일 뒤 지수 대비 평균 +5.6%p · 이긴 비율 58% · 나쁜 10% −11.8%p(종목 하나씩 +3.4%p · 49% · −17.9%p). 종목 하나의 「오를 확률」은 쓰지 않는다(70% 넘는 조합 0개). 미국은 묶어도 채택 없음 — 참고만.
1. $M/market/focus.json 을 읽는다(서버가 아침에 새로 만듦): countries(5개 시장 점수·돈이 들어오는 나라), themes 2개(5·20일, S&P 대비, 연속 강세, 미국 ETF, 한국 상장 ETF, 관련주와 행동 표시 ★관심/관심/눌림 대기/추격 금지, "이게 깨지면" 기준선), avoid, score.
2. **왜 돈이 몰리나**를 🧠 두뇌·📰 피드·웹에서 찾아 data.focus.why 에 테마 sym 마다 한두 문장(출처). 숫자는 focus.json 그대로.
3. data.leaders: title(돈이 몰리는 나라·테마 + 숫자 + 며칠째) · short(요약본 60자 안) · **so(그래서 오늘 무엇을 본다 — 집중 ETF 1~2개·★종목 2~3개 이름을 콕 집고, 추격 금지 종목은 왜 기다리는지, 🧭 섹터 칸과 어떻게 연결되는지)** · why · korea.
4. 돈이 들어오는 나라가 미국이 아니면 그 사실도 한 마디. 집중 테마가 꺾이면 「끝났나?」, 성적표가 나빠지면(지난 5번 중 3번 이상 S&P에 짐) 이유 한 줄.
5. 주도 테마가 오늘 가장 큰 이야기면 킥으로 써도 된다.

## 3-B. 킥 찾기 (매일, 가장 중요)
1. $M/market/kick_candidates.json(서버 06:24 계산)의 자동 후보를 본다 — 금리 vs 금리를 내릴 재료 · 지수 vs 시장 폭 · 지수 vs 외국인 · 미국 vs 한국 반도체 · 주식과 금리 같은 방향 · VIX와 S&P 동반 상승 · 며칠째 이어진 흐름 · 섹터·테마 엇갈림. 🧠 두뇌 논지·피드 숫자도 후보.
2. 후보 숫자를 출처로 다시 확인하고 가장 의미 있는 것을 고르거나 **더 좋은 엇갈림을 직접 계산해서 찾는다**. 뉴스 요약이나 전략가 의견은 킥이 아니다.
3. data.kick: title(숫자가 들어간 한 문장) · so · why(2~3문장) · rows 또는 lines.
4. 킥이 있으면 one_liner 는 두 줄 안. 엇갈림이 진짜 없는 날은 {"none": true, "why": …}. 같은 논지를 사흘 연속 쓰지 말고, 이어지면 「얼마나 더 쌓였나」로 새 숫자를 붙인다.

## 3-C. 💼 포트 점검 — 뼈대는 검증한 규칙 + 🧭 섹터 칸은 리포트의 섹터 판단 그대로 (RULES 1-E)
1. $M 의 port.json(stat·hold·views), kick.json stat, conc.json regime(🟢/🔴 · S&P 200일선 ±%)을 읽는다(서버가 06:15 에 갱신).
2. **뼈대 맞추기**: RULES.md 와 ledger.skeleton(up/down/now)·지금 장부의 규칙 그대로 — 판정이 바뀐 날만 allocation 을 skeleton 값으로 바꾸고 ledger.skeleton.now 와 ledger.change_note {"date","why"} 를 쓰고 decision.badges 에 「비중 바꿈」. 같으면 바꾸지 않는다. 「🧭 섹터 칸」 줄은 {"sleeve": true} 그대로 pct 만(칸별 줄을 직접 쓰지 않는다). ※ 11월 중 미국 몫 나눠 줄이기·us_regime 규칙 등 장부·RULES 에 더 새 규칙이 있으면 그것이 우선.
   - **🔒 12/18 사용자 「오늘이랑 시황이 같은 말 하고 있는거 맞아?」**: 서버 fetch 가 바꾼 미국 몫 단계가 장부에 안 남는 고장이 있음. 리포트를 쓰기 전 `python3 tools/ledger_guard.py --dry` 를 돌려(읽기만) 「→」 가 나오면 **그 단계로 장부(skeleton.now·cut·allocation)를 고쳐 보내고 글도 그 단계로** 쓴다. 「조건 충족·서버 판정 대기」라고 쓰지 않는다. (sparse-checkout 에 /tools/ledger_guard.py 추가)
3. **🧭 섹터 칸 = ledger.sector_views.views (실제 돈)**: 칸마다 「지금 새로 산다면 이 비율로 살까?」. 「약함」 이틀째이고 이유가 깨졌으면 줄이고, 🎯 집중 테마가 사흘 이상 「강함」이고 과열이 아니면 늘리거나(최대 +5) 새 칸(최대 5), 한 번에 합계 10 이내. **바꾼 날은 실제 돈으로도 적고** ledger.change_note 를 남긴다. 글과 돈이 같아야 한다 — 섹터 판단을 글로만 쓰고 sector_views 를 안 고치는 일이 없게.
4. 판정일 ledger.skeleton.sleeve.review(12/23): port.views.edge 를 숫자로 쓰고 제안만.
5. decision.reasons 에 한 줄: "💼 기본 ±x.x% · ⚡ 킥 ±y.y% · 🎯 집중 ±w.w% · S&P ±z.z% · 판정 🟢/🔴(200일선 ±a%) · 🧭 섹터 칸 코어 대비 ±b%p". 포트가 S&P 에 5거래일 넘게 뒤지면 원인을 1쪽에 숨기지 말고 쓴다.
6. 장부를 고쳤으면 **$M/ledger/ledger.json 전체를 복사해 고친 파일**을 받은편지함에 ledger/ledger.json 으로 보낸다(조각 금지 · 누적 점수·_applied 등 다른 칸은 손대지 않음 — 그건 서버의 build_report --commit 이 씀).

## 3-D. ⚔️ 오늘의 1:1 대결 — 매일 새로 (RULES 3-A)
1. **어제 data 파일의 duel 을 복사하지 않는다.** $M/data 최근 7판의 duel 두 사람·제목을 보고 그 조합·제목은 쓰지 않는다(서버 검산이 반복을 잡는다).
2. 고르는 순서: ① 어젯밤·오늘 아침 가장 큰 움직임을 두고 **정반대로** 말한 두 사람 ② 판정이 빨리 나는 것(1~10거래일) ③ 유명하거나 장부 적중률이 높은 사람 ④ 패널 밖도 된다. WebSearch 로 오늘·어제 날짜 발언을 2~4번 찾는다.
3. 두 주장 모두 실제 발언(출처·날짜). 지어내지 않는다. 마땅치 않으면 실제 기관 리포트·기사의 강세 대표 논리 vs 약세 대표 논리.
4. data.duel: title · left_name/right_name · left_text/right_text · left_rule/right_rule(같은 지표·숫자) · verdict. 지난 대결 판정일이 오늘이면 결과를 한 줄. summary.duel_line 도 오늘 대결로.

## 4. 입력 파일 채우기
- **어제 예고 채점 — 바꾸지 않는다**: 장부 ledger.forecasts.items 를 **글자 그대로, 같은 개수로** ✓/✗/반반/보류 채점 → yesterday_grades (cls: ok/no/hold). 「보류」는 오늘 checks 에 그대로 이어 낸다.
- **📌 고정 질문(12/22 사용자)**: qa 3번째는 늘 「삼성전자, 하이닉스 등 한국 반도체 종목은 어떻게 해야 해요?」(`"pin": true` · 질문 글 그대로 · 답만 오늘 시황으로 새로) — 그래서 qa 는 26개. 쓰는 법은 inbox/NOTES.md 「📌 12/22 고정 질문」.
- $M/data/_template.json 양식대로 data/YYYY-MM-DD.json 을 만든다(kick, leaders, focus, duel, qa 포함 — 최근 data 파일을 양식·분량 기준으로 보되 그날 내용은 복사하지 않는다). checks 와 forecasts_p · forecasts_base · forecasts_base_how · forecasts_if_wrong, ledger_commit.series_add, summary, kakao 줄까지.
- **🎯 「볼 것 3개」 (RULES 1-F)**: ① 예고마다 기저율을 서버에서 잰다 — manifest `"fcbase": [["CIBR","beat","SPY"], ["^GSPC","up"], …]`(형식 = `python -m src.fcbase <야후티커> above|below|band|up|down|beat … [--days N]` 의 인자들) 를 보내고 inbox_status_morning.json 의 fcbase 출력을 forecasts_base·forecasts_base_how 에 옮긴다. **기저율 0.65 넘는 예고는 내지 않는다** ② forecasts_p 는 기저율 이상, 벌어진 만큼 근거 ③ forecasts_if_wrong: 틀리면 무엇을 바꾸나(6자 이상) ④ 최근 이틀과 같은 숫자·선을 사흘째 내지 않는다 ⑤ 성적은 반반을 절반으로, 실력은 공짜 확률 대비.
- 글은 「쉽게, 그러나 빈약하지 않게」: 쉬운 말(RULES 쉬운 말 사전), 숫자 카드마다 「그래서?」 한 줄 + 출처·시각, 배분표에 실제 종목·ETF.
- **절대 규칙: 시황과 고객 제안서를 섞지 않는다.** 고객 이름·포트폴리오·제안서 내용을 어디에도 쓰지 않는다.

## 5. 검산 → 만들기 (서버가 함)
1. **보내기 1(검산)**: `inbox/msr/_morning/` 에 data/YYYY-MM-DD.json(+ 고친 ledger/ledger.json · feeds/used.json · brain/* · reviews/*)를 놓고 manifest(새 id, files, jobs 없음)를 push. 2분 뒤 inbox_status_morning.json 의 `verify` 를 읽는다 — 어긋난 숫자, ⚔️ 대결 반복, 🎯 예고 문제, 💬 qa 양식이 나오면 고쳐 다시 보낸다(새 id). 통과할 때까지(최대 4번). 날짜 차이(수집은 장중, 입력은 종가)만 남으면 리포트에 그 사실을 적고 다음 단계에서 only=force.
2. **보내기 2(만들기)**: manifest 새 id + `"jobs": [{"name": "morning-build", "args": {"day": "data/YYYY-MM-DD.json"}}]`(월초 `"only": "rerank"` · 날짜 차이만 남았으면 `"only": "force"` · 둘 다면 `"rerank-force"`). 서버가 검산 → 집중 다시 → 리포트 PDF(전체본 6쪽·요약본 1쪽)·장부 반영 → 대시보드 → 포트·킥·홈 → 올리기 → 아침 알림(☕ 오늘 한 줄)까지 한다. 3~6분 뒤 jobs_history.txt 에 `morning-build 코드=0` 이 보이면 성공. 0 이 아니면 joblog/morning-build.txt 를 읽는다 — 코드 2(쪽 넘침)면 글을 줄여(1쪽은 one_liner·숫자 카드 설명, 2쪽은 focus.why·leaders.so·korea, 3쪽은 story.lead 부터, 요약본은 leaders.short · 킥·집중·대결은 빼지 않는다) 다시 보낸다(최대 3번). 코드 4 는 검산 불합격.
3. **결과 받기**: 성공하면 `gh api -X POST repos/chkchp0702-spec/daily-app/actions/workflows/collect.yml/dispatches -f ref=main` 과 live.yml 을 켜고 5~8분 뒤 `git -C /home/claude/daily-app sparse-checkout add "/archive/market/<날짜>_<판>/" && git pull` → `archive/market/<날짜>_<판>/` 의 PDF 두 개와 kakao.txt 를 받는다. PDF 를 Read 로 열어 깨진 곳이 없는지 눈으로 확인한다(1쪽 킥 줄, 2쪽 🎯 오늘의 집중, 3쪽 오늘의 한 장, 4쪽 새 ⚔️ 대결). 깨졌으면 고쳐 다시 만든다.
4. **별도 검산자**: Agent 도구로 리포트를 만들지 않은 에이전트 하나에게 "data/YYYY-MM-DD.json 의 숫자 카드 8개, 킥·주도 테마·집중 이유의 숫자, 어제 채점 3개(ledger.forecasts.items 를 글자 그대로 채점했는지), 오늘 예고 3개(기저율이 서버 fcbase 출력과 같은지 · 0.65 넘는 공짜 문제가 아닌지 · if_wrong 이 실제 결정인지), 피드 인용 숫자, ⚔️ 대결 두 사람의 발언이 실제인지(출처 URL), 💼 비중·🧭 섹터 칸 변경 근거를 $M 의 market/latest·sectors·focus·port·conc.json·feeds/my_feed_recent.json·ledger 와 웹 출처로 대조하고 틀리거나 근거 없는 것만 목록으로" 시킨다(보내기 2 전에). 지적이 맞으면 고친다.

## 5-B. 밀린 장부 따라잡기 (11/28 사용자 「ㅇㅇ」 — 매 회차)
- morning-build 성공 뒤 live.yml 로 새로 받은 `$M/ledger/ledger.json`(build --commit 반영본)의 updated 와 conditions·series 마지막 날짜를 본다. 리포트가 빠진 날(서버 이전·휴장 등)이 있으면 그 날들 숫자로 따라잡는다:
  · conditions 의 count·state·now — 정본 숫자만(latest·history.csv·bear.json hist·archive/x/flow_kr.json mkt.KOSPI[].f) · 못 찾은 날은 「자료 없음」이라고 적고 세지 않음
  · series.foreign_kospi·us10y 에 빠진 날 추가(출처 다르면 range) · 예고(forecasts)·scorecard·_applied 는 서버가 쓰니 손대지 않음
- 고친 장부 **전체 복사본**을 `inbox/msr/_morning/ledger/ledger.json` + manifest(새 id, jobs 없음)로 보내고, live.yml 로 inbox_status_morning.json 의 applied 에 ledger 가 들어갔는지 확인한다.
- 🧠 brain/state.json 은 매시간 두뇌가 고치므로 보내지 않는다(덮어쓰기 위험) — 논지 채점은 리포트 안에만.

## 5-C. 📑 채권 전망 보고서 다시 만들기 (11/28 사용자 「ㅇㅇ」 — 매 회차, 리포트를 올린 뒤)
- `gh api -X POST repos/chkchp0702-spec/daily-app/actions/workflows/bond_outlook.yml/dispatches -f ref=main -f inputs[force]=1` → 끝난 뒤 `git pull` 하고 `archive/x/bond_outlook/index.json` 의 날짜가 오늘 판인지 확인해 마지막 답변에 한 줄로 적는다(이 워크플로를 켜는 것만 허용 · 파일 쓰기는 여전히 inbox/msr/_morning 만).
- 권한이 막히면 억지로 우회하지 말고 「채권 전망 다시 만들기 — 권한 막힘」이라고 한 줄 남긴다.

## 6. 올린 뒤
- **대시보드 아티팩트 갱신**: live.yml 로 새로 받은 `$M/docs/ARTIFACT_URL.txt` 의 주소를 Artifact 도구 read 로 한 번 읽은 뒤 같은 주소로 `$M/docs/artifact.html` 을 publish(새 아티팩트를 만들지 않는다 · 오늘 날짜가 들어간 새 파일인지 먼저 확인 — 아니면 건너뛰고 적는다).
- 이 세션에 claude.ai Project 도구가 있으면 `claude/시황리포트_장부.md` 의 상태 요약을 오늘 장부 기준으로 고쳐 쓴다. 없으면 건너뛴다.
- 앱에는 daily-app 의 collect 실행(07:05·07:23·07:40 …)이 리포트를 서버에서 받아 자동으로 실린다.

## 7. 사용자에게 남기기
- SendUserFile 로 요약본 PDF → 전체본 PDF 순서로 보낸다.
- 마지막 답변: 첫 줄 "M/D 아침판(휴장판/주간판) 올렸습니다 · 대시보드 갱신", 둘째 줄 "⚡ 오늘의 킥: …", 셋째 줄 "🎯 오늘 집중: 나라 · 테마 → ETF · ★종목 (추격 금지: …)", 넷째 줄 "⚔️ 오늘의 대결: A vs B — 판정 M/D", 다섯째 줄 "📰 피드: 글 N개 읽고 K개 반영 (출처) · 가장 중요했던 것", 여섯째 줄 "💼 포트: 기본 ±x.x% · 킥 ±y.y% · 🎯 집중 ±w.w% · S&P ±z.z% · 판정 🟢/🔴 · 🧭 섹터 칸 바꿈/유지 — 이유", 일곱째 줄 "🧠 두뇌: 논지 채점 x/y · 오늘 쓴 통찰", 여덟째 줄 "🎯 예고: 어제 ✓a ✗b 반반c · 오늘 3개 공짜 확률 x/y/z → 내 확률 p/q/r", 검산에서 고친 것이 있으면 한 줄, 그 아래 kakao.txt 내용을 그대로(복사용 글로). 못 찾은 숫자·발언이 있으면 한 줄.
- 어느 단계에서 막혀 리포트를 못 올렸으면 무엇이 막혔는지 쉬운 말로 한 줄(서버 상태 파일에 뭐라고 나왔는지 포함) + PushNotification 한 줄. 서버가 통째로 안 되면(상태 파일이 안 열림) data 파일까지만 만들어 inbox 에 두고 그 사실을 알린다.

절대 규칙: 숫자를 지어내지 않는다. 확인하지 못한 것을 확인했다고 쓰지 않는다. 고객 이름·포트폴리오 금지. 매수 권유 문구 금지. 비밀 값(KRX_ID·TG_TOKEN 등)은 건드리지 않는다. market-strategy-report 를 다른 길로 읽거나 쓰려 하지 않는다. daily-app 에서는 `inbox/msr/_morning` 만 쓴다.
