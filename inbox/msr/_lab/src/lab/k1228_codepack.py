"""📦 12/28 리포트 프로그램(src·templates) 묶음을 잠가서 내보냄 (사용자 「다른 방법 없어???」 — 탭에서 파일 옮기기 대신)
읽기만 한다 · 서버 프로그램·예약표는 안 바꿈. 묶음은 아래 공개 열쇠로 잠가 market/lab/k1228_codepack.txt 에 글자(base64)로 쓴다
(푸는 열쇠는 Claude 작업 세션에만 있음 → 공개 저장소에 올라가도 내용은 안 보임). 잠그지 못하면 아무것도 쓰지 않는다.
결과: market/lab/k1228_codepack.json
"""
import base64, hashlib, io, json, os, subprocess, tempfile, zipfile, datetime as dt

PUB = """-----BEGIN PUBLIC KEY-----
MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA0G0YhGdFPDdT4w7EnOf/
0zjo/BjV75NKvAq59DkWT/MOP00rf8r1hzwn0F6uMiE8VdC5H4UhSPry+VHCHrM6
WEl8IRFosxdUuw6oomgr9egeFnNyIcTrkC45wBSiqwAJRLgf8nge/YpfrwurbVvd
Sx4sMNwowOqyx9eSRKUPRYuIiXGpXh1QOYdFJFc2RNAp5Ijb3UK/JM4Q8z44FAi/
OjLnupehr9KQDNvJDvzKj383JlBCQShpw/rtK4HuETMbuYTFLf5oFdEIskvxhQ8P
5WkiXpeK6tJsqjx7kMyZh5BE4KW7ss2DUeuVHj5WAT3Z8TD2k/aiOcbYu8TsmhM0
g+I7J9emOHEe0KxGN5Xp1ViNNeRlscgneQuw3JVsJRc5jgWtpxRD80PCZSL/dv4i
DN1S3s2bHOpejsy+HyVPEU11vdA1eQ14SDBUNUvCgvcZ1twSfELEVpGf5KGysIh8
Vofd3Cli8MZI2TLia/yKpLK5DVtYLmjbnzPEqJgsUHu7AgMBAAE=
-----END PUBLIC KEY-----
"""
OUT = os.path.join("market", "lab")


def main():
    os.makedirs(OUT, exist_ok=True)
    R = {"at": dt.datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"), "ok": False}
    try:
        buf = io.BytesIO(); n = 0
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
            for top in ("src", "templates"):
                for d, ds, fs in os.walk(top):
                    ds[:] = [x for x in ds if x != "__pycache__"]
                    for f in fs:
                        p = os.path.join(d, f)
                        if f.endswith((".pyc",)) or os.path.getsize(p) > 3_000_000:
                            continue
                        z.write(p); n += 1
            for f in os.listdir("."):
                if os.path.isfile(f) and f.endswith((".py", ".sh", ".txt", ".toml", ".cfg", ".yml")) and os.path.getsize(f) < 500_000:
                    z.write(f); n += 1
        raw = buf.getvalue()
        R.update(files=n, zip_bytes=len(raw), sha256=hashlib.sha256(raw).hexdigest(), tops=sorted(x for x in os.listdir(".") if os.path.isdir(x) and not x.startswith("."))[:40])
        with tempfile.TemporaryDirectory() as t:
            k, pub, zi, zo, ko = (os.path.join(t, x) for x in ("k", "pub.pem", "z.zip", "z.enc", "k.enc"))
            open(pub, "w").write(PUB); open(zi, "wb").write(raw)
            open(k, "w").write(base64.b64encode(os.urandom(48)).decode())
            for cmd in (["openssl", "enc", "-aes-256-cbc", "-pbkdf2", "-salt", "-pass", "file:" + k, "-in", zi, "-out", zo],
                        ["openssl", "pkeyutl", "-encrypt", "-pubin", "-inkey", pub, "-pkeyopt", "rsa_padding_mode:oaep", "-in", k, "-out", ko]):
                r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
                if r.returncode != 0:
                    raise RuntimeError("openssl: " + (r.stderr or r.stdout)[-300:])
            body = base64.b64encode(open(ko, "rb").read()).decode() + "\n----\n" + base64.encodebytes(open(zo, "rb").read()).decode()
        open(os.path.join(OUT, "k1228_codepack.txt"), "w").write(body)
        R.update(ok=True, txt_bytes=len(body))
    except Exception as e:
        R["err"] = repr(e)[:400]
    json.dump(R, open(os.path.join(OUT, "k1228_codepack.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps(R, ensure_ascii=False)[:600])


if __name__ == "__main__":
    main()
