#!/usr/bin/env bash
# 🔑 12/4 오라클 서버에 「한국 수급 자료 받기」 설치 (사용자 12/3 「2번으로 내일 작업」 = 오라클에 KRX 아이디·비번)
#   갤럭시탭 Cloud Shell 에서 한 줄(‑t 꼭):
#   ssh -t -o StrictHostKeyChecking=no ubuntu@168.110.49.71 'bash <(curl -fsSL https://raw.githubusercontent.com/chkchp0702-spec/daily-app/main/ops/krxflow_install.sh)'
#   하는 일: ① 서버 저장소·비밀 파일(secrets.env) 찾기 ② KRX_ID·KRX_PW 가 없으면 화면에서 직접 입력(비번은 안 보임 · 대화·GitHub 에 안 남음)
#           ③ ~/krxflow/ 에 고정 프로그램(이 파일 안에 그대로 들어 있음) + 전용 파이썬 ④ 외국인·연기금·개인 일별 순매수(코스피·코스닥 1999~)·VKOSPI 받아
#              서버 저장소 market/kr_flow_hist.csv · market/vkospi_hist.csv 로 올림 → 실험 칸(lab)은 이 파일만 읽음(실험 칸은 지금처럼 비밀 값 못 봄)
#           ⑤ 평일 18:40 다시 받기 예약 ⑥ 바로 한 번 받기
set -u
say(){ echo "$@"; }
say "🔑 한국 수급 자료 받기 설치 시작 ($(date '+%F %T'))"
ORIGIN=$(find /home /srv /opt /var -maxdepth 5 -type d -name 'origin.git' 2>/dev/null | head -1)
[ -n "$ORIGIN" ] || { say "❌ origin.git 못 찾음 — 이 화면 사진을 Claude 에게"; exit 1; }
BASE=$(dirname "$ORIGIN"); OWNER=$(stat -c %U "$ORIGIN"); BR=$(git -C "$ORIGIN" symbolic-ref --short HEAD 2>/dev/null || echo main)
SEC=$(sudo find "$BASE" /etc /home /srv /opt -maxdepth 4 -type f -name 'secrets.env' 2>/dev/null | head -1)
[ -n "$SEC" ] || { SEC="$BASE/secrets.env"; sudo touch "$SEC"; sudo chmod 600 "$SEC"; sudo chown "$OWNER" "$SEC"; }
say "✅ 저장소 $ORIGIN · 비밀 파일 $SEC"
has(){ sudo grep -qE "^(export )?$1=.+" "$SEC"; }
if has KRX_ID && has KRX_PW; then
  say "✅ KRX 아이디·비번이 이미 서버에 있음 → 그대로 씀"
else
  say "👉 KRX 정보데이터시스템 아이디·비번을 넣어 주세요 (비번은 쳐도 화면에 안 보임 · 서버 비밀 파일에만 저장)"
  read -r -p "   KRX 아이디: " KID </dev/tty
  read -r -s -p "   KRX 비밀번호: " KPW </dev/tty; echo
  [ -n "$KID" ] && [ -n "$KPW" ] || { say "❌ 비어 있음 — 다시 붙여넣기"; exit 1; }
  sudo sed -i '/^\(export \)\?KRX_ID=/d;/^\(export \)\?KRX_PW=/d' "$SEC"
  printf 'KRX_ID=%s\nKRX_PW=%s\n' "$KID" "$KPW" | sudo tee -a "$SEC" >/dev/null; unset KPW
  say "✅ 서버 비밀 파일에 저장"
fi
mkdir -p ~/krxflow
cat > ~/krxflow/conf.sh <<C
ORIGIN="$ORIGIN"; BR="$BR"; OWNER="$OWNER"; SEC="$SEC"
C
if [ ! -x ~/krxflow/venv/bin/python3 ]; then
  say "… 전용 파이썬 만드는 중(2~4분 · 그대로 두세요)"
  python3 -m venv ~/krxflow/venv >/dev/null 2>&1 || { sudo apt-get -qq update >/dev/null 2>&1; sudo DEBIAN_FRONTEND=noninteractive apt-get -qq install -y python3-venv >/dev/null 2>&1; python3 -m venv ~/krxflow/venv; }
fi
~/krxflow/venv/bin/pip install -q --upgrade pip pykrx pandas >/dev/null 2>&1
~/krxflow/venv/bin/python3 -c 'import pykrx, pandas' 2>/dev/null || { say "❌ pykrx 설치 실패 — 이 화면 사진을 Claude 에게"; exit 1; }
say "✅ 전용 파이썬 + pykrx"
cat > ~/krxflow/flow.py <<'P'
# 🔑 외국인·연기금·개인 일별 순매수(억원, 코스피·코스닥) + VKOSPI → CSV (이미 있으면 올해·작년만 다시 받아 합침)
import os, sys, datetime as dt, time
import pandas as pd
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
from pykrx import stock
F = os.path.join(out, "kr_flow_hist.csv"); V = os.path.join(out, "vkospi_hist.csv")
old = pd.read_csv(F, parse_dates=["date"]) if os.path.exists(F) else None
y0 = 1999 if old is None or len(old) < 1000 else dt.date.today().year - 1
rows = []; t0 = time.time()
for nm in ("KOSPI", "KOSDAQ"):
    for y in range(y0, dt.date.today().year + 1):
        try:
            d = stock.get_market_trading_value_by_date("%d0101" % y, "%d1231" % y, nm, detail=True)
        except Exception as e:
            print("못 받음", nm, y, str(e)[:80]); continue
        if d is None or not len(d): print("빈 자료", nm, y); continue
        col = lambda *ks: next((c for c in d.columns if any(k in str(c) for k in ks)), None)
        x = pd.DataFrame({"date": pd.to_datetime(d.index), "mk": nm.lower(),
                          "frg": d[col("외국인")] / 1e8 if col("외국인") else None,
                          "pen": d[col("연기금")] / 1e8 if col("연기금") else None,
                          "ind": d[col("개인")] / 1e8 if col("개인") else None})
        rows.append(x); time.sleep(0.3)
new = pd.concat(rows) if rows else pd.DataFrame(columns=["date", "mk", "frg", "pen", "ind"])
allf = pd.concat([old, new]) if old is not None else new
allf = allf.drop_duplicates(["date", "mk"], keep="last").sort_values(["mk", "date"])
allf.to_csv(F, index=False, float_format="%.1f")
print("수급", len(allf), "줄", allf.groupby("mk")["date"].agg(["min", "max"]).to_dict() if len(allf) else "없음")
vk = None
try:
    for mkt in ("KOSPI", "테마", "파생"):
        try: tks = stock.get_index_ticker_list(market=mkt)
        except Exception: continue
        for t in tks:
            if "변동성" in stock.get_index_ticker_name(t):
                parts = []
                for y in range(2003, dt.date.today().year + 1):
                    try:
                        z = stock.get_index_ohlcv("%d0101" % y, "%d1231" % y, t)
                        if z is not None and len(z): parts.append(z)
                    except Exception: pass
                if parts:
                    z = pd.concat(parts); vk = pd.DataFrame({"date": pd.to_datetime(z.index), "close": z[z.columns[3]].astype(float)})
                    vk = vk[vk.close > 0].drop_duplicates("date"); vk.to_csv(V, index=False)
                    print("VKOSPI", t, len(vk), "줄", vk.date.min().date(), "~", vk.date.max().date())
                break
        if vk is not None: break
except Exception as e:
    print("VKOSPI 못 받음", str(e)[:80])
if vk is None: print("VKOSPI 못 찾음")
print("걸린 시간", int(time.time() - t0), "초")
P
cat > ~/krxflow/run.sh <<'R'
#!/usr/bin/env bash
# 평일 저녁: 비밀 파일에서 KRX_ID·KRX_PW 만 읽어 flow.py 실행 → 서버 저장소 market/ 에 올림
set -u
. ~/krxflow/conf.sh
exec 9>~/krxflow/.lock; flock -n 9 || exit 0
# 12/4 10:05 고침: 값에 따옴표(" ')가 있으면 벗김
KRX_ID=$(sudo sed -n 's/^\(export \)\?KRX_ID=//p' "$SEC" | tail -1 | sed "s/^[\"']//;s/[\"']\s*$//"); KRX_PW=$(sudo sed -n 's/^\(export \)\?KRX_PW=//p' "$SEC" | tail -1 | sed "s/^[\"']//;s/[\"']\s*$//")
T=$(mktemp -d); chmod 755 "$T"; trap 'sudo rm -rf "$T" 2>/dev/null || rm -rf "$T"' EXIT
git clone -q --depth 1 -b "$BR" "file://$ORIGIN" "$T/r" || exit 1
mkdir -p "$T/r/market/lab"
# 12/4 10:05 고침: 받은 결과 줄을 market/lab/krxflow_log.txt 에도 남김(앱 저장소로 복사돼 Claude 가 확인) · 없는 파일 때문에 git add 가 통째로 실패하던 것 → 하나씩
env -i HOME="$HOME" PATH=/usr/bin:/bin KRX_ID="$KRX_ID" KRX_PW="$KRX_PW" ~/krxflow/venv/bin/python3 ~/krxflow/flow.py "$T/r/market" 2>&1 | grep -v "^$" | tail -60 | tee "$T/r/market/lab/krxflow_log.txt"
echo "KRX_ID 길이 ${#KRX_ID} · KRX_PW 길이 ${#KRX_PW} · $(date '+%F %T')" >> "$T/r/market/lab/krxflow_log.txt"
cd "$T/r"; for f in market/kr_flow_hist.csv market/vkospi_hist.csv market/lab/krxflow_log.txt; do [ -f "$f" ] && git add "$f"; done
git -c user.name=krxflow -c user.email=krxflow@localhost commit -q -m "🔑 한국 수급·VKOSPI $(date '+%F %H:%M')" || { echo "바뀐 것 없음"; exit 0; }
G="git"; if [ "$OWNER" != "$(whoami)" ]; then chmod -R a+rwX "$T"; G="sudo -u $OWNER git -c safe.directory=*"; fi
for i in 1 2 3 4 5; do $G push -q origin "HEAD:$BR" && { echo "✅ 올림"; break; }; git -c user.name=krxflow -c user.email=krxflow@localhost pull -q --rebase origin "$BR" || { git rebase --abort; sleep 5; }; done
R
chmod +x ~/krxflow/run.sh
( crontab -l 2>/dev/null | grep -v 'krxflow/run.sh'; echo "40 18 * * 1-5 bash \$HOME/krxflow/run.sh >> \$HOME/krxflow/run.log 2>&1" ) | crontab -
say "✅ 평일 18:40 예약 걸림"
say "… 처음 받는 중(1999년부터라 3~8분 · 그대로 두세요)"
bash ~/krxflow/run.sh 2>&1 | tail -8
say "🎉 끝 · 이 화면 마지막 몇 줄(수급 n줄 · VKOSPI n줄 · ✅ 올림)이 보이면 성공 — Claude 가 이어서 검증 돌림 (창 닫아도 됨)"
