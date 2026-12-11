"""🛟 12/11 냉정 분석 10차 C13 — 앱 대피소 (사용자 「C 13 진행」: 앱 화면을 오라클 서버에도 두고 둘째 주소 준비)
GitHub 가 daily-app 까지 막아도 앱 화면이 열리게, 앱 화면 파일을 이 서버의 market/lab/app/ 에 복사해 둔다.
  · 받는 것: 저장소 맨 위 파일(index.html·*.js·sw.js·그림) + img · lib · tarot · eye · archive/x · archive/m · archive/mb  (프로그램 .py·tools·inbox·.github 은 안 둠)
  · 쓰는 곳: market/lab/app/ 하나뿐 (새로 받은 것을 app.new 에 다 만든 뒤 한 번에 바꿔 끼움 — 받다 실패하면 옛 것 그대로)
  · 서버 프로그램·예약표·다른 폴더는 건드리지 않음. 디스크 여유 1GB 아래면 아무것도 안 함.
결과: market/lab/k1211_shelter.json
"""
import json, os, shutil, subprocess, datetime as dt

URL = "https://github.com/chkchp0702-spec/daily-app"
DST = os.path.join("market", "lab", "app")
TMP = "/tmp/ch_shelter_clone"
KEEP = ["img", "lib", "tarot", "eye", "archive/x", "archive/m", "archive/mb"]
DROP_EXT = (".py", ".sh", ".md", ".yml", ".patch")
DROP_DIR = {".git", ".github", "tools", "inbox", "scripts", "probe", "ops", "opdb", "oppdf", "vid"}


def sh(*a, t=900):
    r = subprocess.run(list(a), capture_output=True, text=True, timeout=t)
    return r.returncode, (r.stdout + r.stderr)[-400:]


def main():
    os.makedirs(os.path.join("market", "lab"), exist_ok=True)
    R = {"at": dt.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"), "ok": False, "steps": []}
    try:
        free = shutil.disk_usage(".").free / 1e9
        R["free_gb"] = round(free, 1)
        if free < 1.0:
            R["why"] = "디스크 여유 1GB 아래 — 안 함"
            return R
        shutil.rmtree(TMP, ignore_errors=True)
        c, o = sh("git", "clone", "--depth", "1", "--filter=blob:none", "--sparse", URL, TMP)
        R["steps"].append(["clone", c, o[-160:]])
        if c != 0:
            R["why"] = "받기 실패"
            return R
        c, o = sh("git", "-C", TMP, "sparse-checkout", "set", *KEEP)
        R["steps"].append(["sparse", c, o[-160:]])
        if c != 0:
            R["why"] = "고르기 실패"
            return R
        c, sha = sh("git", "-C", TMP, "rev-parse", "--short", "HEAD")
        R["sha"] = sha.strip()
        new = DST + ".new"
        shutil.rmtree(new, ignore_errors=True)
        n = size = 0
        for base, dirs, files in os.walk(TMP):
            rel = os.path.relpath(base, TMP)
            dirs[:] = [d for d in dirs if not (rel == "." and d in DROP_DIR) and d != ".git"]
            for f in files:
                if f.endswith(DROP_EXT) or f.startswith(".git"):
                    continue
                src = os.path.join(base, f)
                dst = os.path.join(new, rel, f) if rel != "." else os.path.join(new, f)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(src, dst)
                n += 1
                size += os.path.getsize(dst)
        if not os.path.isfile(os.path.join(new, "index.html")) or n < 100:
            R["why"] = "파일이 모자람(%d개)" % n
            return R
        open(os.path.join(new, "shelter.json"), "w", encoding="utf-8").write(json.dumps({"at": R["at"], "sha": R["sha"], "files": n}, ensure_ascii=False))
        old = DST + ".old"
        shutil.rmtree(old, ignore_errors=True)
        if os.path.isdir(DST):
            os.rename(DST, old)
        os.rename(new, DST)
        shutil.rmtree(old, ignore_errors=True)
        R.update({"ok": True, "files": n, "mb": round(size / 1e6, 1), "ver": open(os.path.join(DST, "version.txt")).read().strip() if os.path.isfile(os.path.join(DST, "version.txt")) else ""})
    except Exception as e:
        R["why"] = str(e)[:200]
    finally:
        shutil.rmtree(TMP, ignore_errors=True)
    return R


if __name__ == "__main__":
    R = main()
    json.dump(R, open(os.path.join("market", "lab", "k1211_shelter.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps(R, ensure_ascii=False))
