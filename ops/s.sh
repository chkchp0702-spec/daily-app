#!/usr/bin/env bash
# 📦 12/23 리포트 프로그램(src·templates) 묶음을 화면 출력으로 내보냄 — 읽기만 · 서버에서 아무것도 안 바꿈
#   Cloud Shell:  ssh ubuntu@168.110.49.71 "curl -sL https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/s.sh|bash" > m.zip
O=$(find /home /srv /opt /var -maxdepth 5 -type d -name origin.git 2>/dev/null | head -1)
[ -n "$O" ] || { echo "❌ origin.git 못 찾음" >&2; exit 1; }
U=$(stat -c %U "$O"); G="git"; [ "$U" != "$(whoami)" ] && G="sudo -u $U git"
P=$($G -c safe.directory='*' -C "$O" ls-tree --name-only HEAD | grep -E '^(src|templates)$' | tr '\n' ' ')
[ -n "$P" ] || { echo "❌ src·templates 폴더 없음" >&2; exit 1; }
$G -c safe.directory='*' -C "$O" archive --format=zip HEAD $P
