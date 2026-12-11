#!/usr/bin/env bash
# 🚚 11/27 플랜 B — market-strategy-report 를 GitHub 에서 clone 하던 자리를 오라클 서버에서 받아 오는 것으로 바꿈
#   서버(https://168-110-49-71.sslip.io/) 는 같은 계산 공장이 같은 경로로 파일을 내보냄 (목록 기능은 없음 → 받을 파일 이름을 여기서 만듦)
#   사용:  bash tools/srv_pull.sh mirror  <대상 폴더>   → market·brain·feeds·ledger 의 앱용 JSON (이름은 archive/m 에 있던 것 기준)
#          bash tools/srv_pull.sh collect <대상 폴더>   → 최근 12일 리포트 PDF·kakao.txt·data/날짜.json · history.csv · ledger · 회고 md
#   서버에서 못 받은 파일은 archive/m 의 예전 사본으로 채움(mirror) — 사본이 지워지지 않게
#   GitHub 저장소가 다시 열리면 workflow 에서 이 줄을 원래 git clone 으로 되돌리면 됨
set -u
MODE="${1:?mirror|collect|brain}"; OUT="${2:?대상 폴더}"
SRV="${MSR_SRV:-https://168-110-49-71.sslip.io}"
mkdir -p "$OUT"
ok=0; miss=0; missed=""; omiss=0; omissed=""
get(){   # get <경로>  → 성공 0
  local rel="$1" dst="$OUT/$1"
  mkdir -p "$(dirname "$dst")"
  if curl -sf --max-time 30 -o "$dst.part" "$SRV/$rel?$(date +%s)"; then mv "$dst.part" "$dst"; ok=$((ok+1)); return 0; fi
  rm -f "$dst.part"
  # 🔧 12/4 있을 수도 없을 수도 있는 파일(휴장일 data · 주간·월간 리뷰)은 「못 받음」에 안 셈 → miss 는 진짜 빠진 것만 (opt_missed 에 따로)
  if [ -n "${OPT:-}" ]; then omiss=$((omiss+1)); omissed="${omissed:+$omissed, }\"$rel\""; return 1; fi
  miss=$((miss+1)); missed="${missed:+$missed, }\"$rel\""; return 1   # 🔧 12/1 못 받은 파일 이름을 남김(_pulled.json missed)
}
if [ "$MODE" = "mirror" ]; then
  # 서버 쪽 새 파일도 받도록 이름 목록 = archive/m 에 있던 것 + 꼭 필요한 것
  { cd archive/m 2>/dev/null && find market brain feeds ledger -name '*.json' 2>/dev/null; cd - >/dev/null 2>&1; echo brain/state.json; echo ledger/ledger.json; echo market/say.json; } | sort -u | while read -r rel; do
    [ -n "$rel" ] || continue
    get "$rel" || { [ -f "archive/m/$rel" ] && mkdir -p "$(dirname "$OUT/$rel")" && cp "archive/m/$rel" "$OUT/$rel"; }
  done
  echo "srv_pull mirror: $(find "$OUT" -name '*.json' | wc -l) 개 준비"
  # 서버가 통째로 안 되면 실패로 알림(사본은 그대로 둠)
  curl -sf --max-time 20 -o /dev/null "$SRV/market/bear.json" || { echo "⚠ 서버 응답 없음 — 사본 유지"; exit 3; }
elif [ "$MODE" = "brain" ]; then
  # 🧠 두뇌(예약 작업)가 읽을 것 — 두뇌는 서버에 못 닿아서 여기(archive/mb)로 매시간 받아 둠
  T=$(TZ=Asia/Seoul date +%F); Y=$(TZ=Asia/Seoul date -d "-1 day" +%F)
  for rel in RULES.md brain/README.md brain/state.json brain/insights.md brain/ideas.md brain/bubble_manual.json "brain/log/$T.md" "brain/log/$Y.md" \
             feeds/ai_found.json feeds/hot.json feeds/used.json ledger/ledger.json \
             market/latest.json market/focus.json market/port.json market/kick.json market/kick_cands.json market/edge.json market/bear.json \
             market/say.json market/floor_check.json market/analog_pick.json market/analog.json market/us_regime.json market/qa.json \
             market/sentiment.json market/bubble.json market/bubble_proxy.json market/bets_score.json market/peers.json market/conc.json market/home.json market/sectors.json; do
    get "$rel" || true
  done
  # v2(11/27): 아침 리포트·백테스트용 — 최근 8일 data · 양식 · 성적표 · 서버 상태
  for i in $(seq 0 7); do OPT=1 get "data/$(TZ=Asia/Seoul date -d "-$i day" +%F).json" >/dev/null || true; done
  T0=$(TZ=Asia/Seoul date +%F); M0=$(TZ=Asia/Seoul date -d "-1 month" +%Y-%m)
  for rel in data/_template.json README.md requirements.txt market/scores.json market/kick_candidates.json market/port_log.json market/history.csv \
             docs/artifact.html docs/ARTIFACT_URL.txt \
             brain/daily_ideas.md brain/return_insights.md brain/upgrades.md brain/kick_lab.md \
             inbox_status.json inbox_status_morning.json inbox_status_bt.json inbox_status_misc.json jobs_history.txt \
             joblog/inbox.txt joblog/morning-pre.txt joblog/morning-build.txt joblog/review.txt joblog/bear-fast.txt; do get "$rel" >/dev/null || true; done
  for rel in "reviews/weekly_$T0.md" "reviews/weekly_$T0.json" "reviews/$M0.md"; do OPT=1 get "$rel" >/dev/null || true; done
  # 🧪 11/27 서버 실험 칸(lab) — 상태·로그·설명서 + 이번에 나온 결과 파일
  if get inbox_status_lab.json >/dev/null; then
    get market/lab/_api.md >/dev/null || true; get market/lab/_last_log.txt >/dev/null || true
    for rel in $(python3 -c "import json,sys;[print(x) for x in json.load(open(sys.argv[1])).get('outputs',[]) if x.startswith('market/lab/') and not x.startswith('market/lab/app') and x.endswith(('.json','.md','.txt'))]" "$OUT/inbox_status_lab.json" 2>/dev/null); do get "$rel" >/dev/null || true; done
  fi
  if get feeds/my_feed.json; then python3 tools/feed_trim.py "$OUT/feeds/my_feed.json" "$OUT/feeds/my_feed_recent.json" && rm -f "$OUT/feeds/my_feed.json"; fi
  echo "{\"at\": \"$(TZ=Asia/Seoul date '+%F %H:%M') KST\", \"from\": \"$SRV\", \"ok\": $ok, \"miss\": $miss, \"missed\": [${missed:-}], \"opt_miss\": $omiss, \"opt_missed\": [${omissed:-}]}" > "$OUT/_pulled.json"
  echo "srv_pull brain: $ok 개 받음 · 못 받음 $miss · (없어도 되는 것 $omiss)"
  curl -sf --max-time 20 -o /dev/null "$SRV/market/bear.json" || { echo "⚠ 서버 응답 없음"; exit 3; }
elif [ "$MODE" = "collect" ]; then
  for i in $(seq 0 11); do
    d=$(TZ=Asia/Seoul date -d "-$i day" +%F); u=${d//-/_}
    for s in AM HOL WK PM; do
      dir="reports/${d}_$s"
      if get "$dir/Market_Strategy_Summary_${u}_$s.pdf"; then
        get "$dir/Market_Strategy_Report_${u}_$s.pdf"; get "$dir/kakao.txt"
      else rmdir "$OUT/$dir" 2>/dev/null; fi
    done
    get "data/$d.json" >/dev/null || true
    get "reviews/weekly_$d.md" >/dev/null || true
  done
  for m in $(TZ=Asia/Seoul date +%Y-%m) $(TZ=Asia/Seoul date -d "-1 month" +%Y-%m); do get "reviews/$m.md" >/dev/null || true; done
  get market/history.csv; get ledger/ledger.json
  echo "srv_pull collect: $ok 개 받음"
fi
exit 0
