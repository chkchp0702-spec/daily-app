#!/usr/bin/env bash
# 📮 12/17 앱 기록 받는 칸(chlog) 설치 — ntfy.sh 가 웹페이지에서 보낸 글을 막아서, 앱 기록을 이 서버에 직접 쌓음(다른 곳으로 전달 안 함)
#   Cloud Shell 한 줄:  ssh -o StrictHostKeyChecking=no ubuntu@168.110.49.71 "curl -fsSL https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/chlog_install.sh | bash"
#   하는 일: ① chlog.py 받기 ② systemd 서비스(전용 임시 사용자 · 저장은 /var/lib/chlog 만) ③ Caddy 에 /log/* 한 칸 추가 ④ 시험 · 실패하면 Caddy 원래대로
set -u
F=/etc/caddy/Caddyfile
RAW=https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/chlog.py
echo "📮 기록 칸 설치 시작 ($(date '+%F %T'))"
[ -f "$F" ] || { echo "❌ $F 없음 — 이 화면 사진을 Claude 에게"; exit 1; }
sudo mkdir -p /srv/chlog
sudo curl -fsSL "$RAW" -o /srv/chlog/chlog.py || { echo "❌ chlog.py 못 받음 — 이 화면 사진을 Claude 에게"; exit 1; }
python3 -c "import ast; ast.parse(open('/srv/chlog/chlog.py').read())" ||   # 12/18 py_compile 은 /srv/chlog 에 __pycache__ 를 쓰려다 권한 오류 → 읽기만 하는 검사로
  { echo "❌ chlog.py 문법 오류 — 이 화면 사진을 Claude 에게"; exit 1; }
PORT=8097
for p in 8097 8096 8095 8094; do if ! ss -ltn 2>/dev/null | grep -q ":$p "; then PORT=$p; break; fi; done
grep -q "reverse_proxy 127.0.0.1:" "$F" && grep -q "handle /log/\*" "$F" && PORT=$(grep -A1 "handle /log/\*" "$F" | grep -oE '127\.0\.0\.1:[0-9]+' | cut -d: -f2)
sudo tee /etc/systemd/system/chlog.service >/dev/null <<UNIT
[Unit]
Description=CH Investing app log receiver
After=network.target
[Service]
ExecStart=/usr/bin/python3 /srv/chlog/chlog.py $PORT
DynamicUser=yes
StateDirectory=chlog
Restart=always
RestartSec=3
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
MemoryMax=200M
[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable chlog >/dev/null 2>&1
sudo systemctl restart chlog
sleep 2
curl -fsS "http://127.0.0.1:$PORT/log/ping" >/dev/null || { echo "❌ 기록 칸이 안 켜짐 — 이 화면 사진을 Claude 에게"; sudo journalctl -u chlog -n 15 --no-pager; exit 1; }
echo "✅ 기록 칸 켜짐 (포트 $PORT)"
if ! grep -q "handle /log/\*" "$F"; then
  sudo cp "$F" "$F.bak1217"
  sudo python3 - "$F" "$PORT" <<'PY'
import sys
p, port = sys.argv[1], sys.argv[2]
s = open(p).read()
blk = "\thandle /log/* {\n\t\treverse_proxy 127.0.0.1:%s\n\t}\n" % port
i = s.find("\thandle {")
if i < 0:
    i = s.find("handle {")
if i < 0:
    sys.exit("no handle block")
s = s[:i] + blk + s[i:]
open(p, "w").write(s)
PY
  if ! sudo caddy validate --config "$F" --adapter caddyfile >/tmp/cv.log 2>&1; then
    echo "❌ Caddy 설정 검사 실패 — 원래대로 되돌림"; tail -5 /tmp/cv.log; sudo cp "$F.bak1217" "$F"; exit 1; fi
  sudo systemctl reload caddy || sudo systemctl restart caddy
  sleep 3
fi
H=$(grep -m1 -oE '^[A-Za-z0-9.-]+\.sslip\.io' "$F"); [ -n "$H" ] || H=168-110-49-71.sslip.io
R=$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "Origin: https://chkchp0702-spec.github.io" -d "install-test" "https://$H/log/chkchp-probe-1217")
G=$(curl -s "https://$H/log/chkchp-probe-1217/json?poll=1&since=1h" | grep -c install-test)
W=$(curl -s -o /dev/null -w "%{http_code}" "https://$H/market/say.json")
echo "시험: 저장 $R (200 이어야) · 읽기 $G (1 이상이어야) · 원래 자료 $W (200 이어야)"
if [ "$R" = "200" ] && [ "$G" -ge 1 ] && [ "$W" = "200" ]; then echo "✅ 끝 — 이제 앱 기록이 이 서버에 쌓여요"; else
  echo "❌ 시험 실패 — Caddy 원래대로 되돌림 · 이 화면 사진을 Claude 에게"
  [ -f "$F.bak1217" ] && sudo cp "$F.bak1217" "$F" && sudo systemctl reload caddy; exit 1; fi
