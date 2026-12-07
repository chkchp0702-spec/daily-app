#!/usr/bin/env bash
# 🩹 12/7 아침 리포트 「🔁 시장별 지금 규칙」 미국 두 줄을 💼 포트 규칙(주식 100% · 3일 확인)과 같은 말로
#   Cloud Shell 에서 한 줄:  ssh -o StrictHostKeyChecking=no ubuntu@168.110.49.71 "curl -fsSL https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/fix1207.sh | bash"
#   하는 일: 서버 안 저장소(origin.git)에서 src/build_report.py 의 rules_now() 한 곳만 고쳐 올림 · 문법 검사 통과할 때만 · 다시 돌려도 안전
set -u
say(){ echo "$@"; }
ORIGIN=$(find /home /srv /opt /var -maxdepth 5 -type d -name 'origin.git' 2>/dev/null | head -1)
[ -n "$ORIGIN" ] || { say "❌ origin.git 못 찾음 — 이 화면 사진을 Claude 에게"; exit 1; }
BR=$(git -C "$ORIGIN" symbolic-ref --short HEAD 2>/dev/null || echo main)
OWNER=$(stat -c %U "$ORIGIN")
T=$(mktemp -d); chmod 777 "$T"; trap 'sudo rm -rf "$T" 2>/dev/null || rm -rf "$T"' EXIT
G="git"; [ "$OWNER" != "$(whoami)" ] && G="sudo -u $OWNER git -c safe.directory=*"
$G clone -q -b "$BR" "file://$ORIGIN" "$T/r" || { say "❌ 저장소 복사 실패"; exit 1; }
cd "$T/r"
curl -fsSL "https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/fix1207_patch.py?$(date +%s)" -o "$T/fix.py" || { say "❌ 고침 파일 못 받음"; exit 1; }
[ "$OWNER" != "$(whoami)" ] && sudo chown -R "$(whoami)" "$T/r"
python3 "$T/fix.py" src/build_report.py; c=$?
[ $c -eq 0 ] || { say "❌ 고치지 못함(코드=$c) — 이 화면 사진을 Claude 에게"; exit 1; }
python3 -m py_compile src/build_report.py || { say "❌ 문법 검사 실패 — 아무것도 안 올림"; exit 1; }
if git diff --quiet; then say "✅ 이미 고쳐져 있음 — 끝"; exit 0; fi
git add src/build_report.py
git -c user.name=fix -c user.email=fix@localhost -c commit.gpgsign=false commit -q -m "🩹 12/7 시장별 지금 규칙 미국 두 줄 = 💼 포트 규칙(say.json us)"
[ "$OWNER" != "$(whoami)" ] && sudo chown -R "$OWNER" "$T/r"
GI="-c user.name=fix -c user.email=fix@localhost"
for i in 1 2 3 4 5; do
  $G -C "$T/r" $GI push -q origin "HEAD:$BR" 2>/dev/null
  if $G -C "$ORIGIN" show "$BR:src/build_report.py" 2>/dev/null | grep -q fix1207; then say "🎉 고침 들어간 것 확인함 · Claude 가 리포트를 다시 만들어 확인함 (이 창은 닫아도 됨)"; exit 0; fi
  $G -C "$T/r" rebase --abort 2>/dev/null; $G -C "$T/r" $GI pull -q --rebase origin "$BR" 2>/dev/null || $G -C "$T/r" rebase --abort 2>/dev/null; sleep 4
done
say "❌ 올리기 실패 — 이 화면 사진을 Claude 에게"; exit 1
