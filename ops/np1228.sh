#!/usr/bin/env bash
# 📰 12/28 아침 리포트 새 틀(신문 1면 + 근거 · 4쪽 / ☕ 쉬어 가는 날 2쪽) 넣기 — 사용자 「오키 그럼 다 진행」
#   Cloud Shell 에서 한 줄:  ssh -o StrictHostKeyChecking=no ubuntu@168.110.49.71 "curl -fsSL https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/np1228.sh | bash -s -- <열쇠>"
#   하는 일: 서버 안 저장소(origin.git)에 고침 파일(np1228.enc · 열쇠로 풀림)을 적용 —
#            새 파일 src/front.py · templates/report2.html.j2 / 고침 src/build_report.py · src/charts.py · templates/summary.html.j2
#   안전: 적용 시험(git apply --check)·문법 검사 통과할 때만 올림 · 다시 돌려도 안전 · 새 틀이 실패·넘치면 리포트는 예전 틀로 저절로 나감
#   되돌리기: 서버 저장소에서 이 커밋 하나를 git revert
set -u
say(){ echo "$@"; }
KEY="${1:-}"; [ -n "$KEY" ] || { say "❌ 열쇠가 빠졌음 — Claude 가 준 한 줄을 그대로 붙여넣기"; exit 1; }
ORIGIN="${NP_ORIGIN:-$(find /home /srv /opt /var -maxdepth 5 -type d -name 'origin.git' 2>/dev/null | head -1)}"
[ -n "$ORIGIN" ] || { say "❌ origin.git 못 찾음 — 이 화면 사진을 Claude 에게"; exit 1; }
RAW="${NP_RAW:-https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops}"
BR=$(git -C "$ORIGIN" symbolic-ref --short HEAD 2>/dev/null || echo main)
OWNER=$(stat -c %U "$ORIGIN")
T=$(mktemp -d); chmod 777 "$T"; trap 'sudo rm -rf "$T" 2>/dev/null || rm -rf "$T"' EXIT
G="git"; [ "$OWNER" != "$(whoami)" ] && G="sudo -u $OWNER git -c safe.directory=*"
$G clone -q -b "$BR" "file://$ORIGIN" "$T/r" || { say "❌ 저장소 복사 실패"; exit 1; }
[ "$OWNER" != "$(whoami)" ] && sudo chown -R "$(whoami)" "$T/r"
cd "$T/r"
if grep -q "front_build" src/build_report.py 2>/dev/null && [ -f src/front.py ] && [ -f templates/report2.html.j2 ]; then say "✅ 이미 들어가 있음 — 끝"; exit 0; fi
curl -fsSL "$RAW/np1228.enc?$(date +%s)" -o "$T/p.enc" || { say "❌ 고침 파일 못 받음"; exit 1; }
base64 -d "$T/p.enc" 2>/dev/null | openssl enc -d -aes-256-cbc -pbkdf2 -pass "pass:$KEY" -out "$T/p.patch" 2>/dev/null || { say "❌ 열쇠가 안 맞음 — 한 줄을 다시 그대로 붙여넣기"; exit 1; }
git apply --check "$T/p.patch" 2>"$T/err" || { say "❌ 서버 프로그램이 받아 간 뒤로 바뀌어 고침이 안 맞음 — 아무것도 안 바꿈 · 이 화면 사진을 Claude 에게"; head -5 "$T/err"; exit 1; }
git apply "$T/p.patch" || { say "❌ 적용 실패 — 아무것도 안 올림"; exit 1; }
python3 -m py_compile src/build_report.py src/front.py src/charts.py || { say "❌ 문법 검사 실패 — 아무것도 안 올림"; exit 1; }
git add src/build_report.py src/charts.py src/front.py templates/summary.html.j2 templates/report2.html.j2
git -c user.name=fix -c user.email=fix@localhost -c commit.gpgsign=false commit -q -m "📰 np1228 아침 리포트 새 틀 — 신문 1면·13곳 열지도·주도주 차트·정상 범위·놀람 크기 (실패하면 예전 틀)" || { say "❌ 기록 실패"; exit 1; }
[ "$OWNER" != "$(whoami)" ] && sudo chown -R "$OWNER" "$T/r"
GI="-c user.name=fix -c user.email=fix@localhost"
for i in 1 2 3 4 5; do
  $G -C "$T/r" $GI push -q origin "HEAD:$BR" 2>/dev/null
  if $G -C "$ORIGIN" show "$BR:src/front.py" >/dev/null 2>&1 && $G -C "$ORIGIN" show "$BR:src/build_report.py" 2>/dev/null | grep -q "front_build"; then say "🎉 새 틀 들어간 것 확인함 · 내일 아침판부터 4쪽으로 나감 (이 창은 닫아도 됨)"; exit 0; fi
  $G -C "$T/r" rebase --abort 2>/dev/null; $G -C "$T/r" $GI pull -q --rebase origin "$BR" 2>/dev/null || $G -C "$T/r" rebase --abort 2>/dev/null; sleep 4
done
say "❌ 올리기 실패 — 이 화면 사진을 Claude 에게"; exit 1
