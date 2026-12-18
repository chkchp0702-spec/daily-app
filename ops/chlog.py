#!/usr/bin/env python3
"""📮 12/17 앱 기록 받는 칸 (chlog) — 오라클 서버에서 돎 · 설치: ops/chlog_install.sh
   ntfy.sh 가 12/16 밤부터 웹페이지에서 보낸 글을 전부 막아서(403 blocked), 앱이 보내던 기록(사용 현황·오류·의견함·예측 게임·관심종목 동기화 등)을
   ntfy 대신 우리 서버에 직접 쌓음. 다른 곳으로 전달하지 않음 — 여기 저장만 하고, GitHub 작업이 읽어 감.
   주소(Caddy /log/* → 127.0.0.1:PORT):
     POST|PUT /log/<주제>[?title=&message=&filename=]   글 하나 저장 (filename 있으면 몸통은 첨부 파일)
     POST     /log/                                       {"topic","message","title"} JSON 한 덩어리 (ntfy 루트 보내기와 같은 꼴)
     GET      /log/<주제>/json?poll=1&since=12h|all|<유닉스초>   ntfy 와 같은 꼴(한 줄에 JSON 하나)
     GET      /log/att/<번호>                               첨부 파일
   지킴: 허용 주제만 · 글 64KB · 첨부 15MB · 보관 72시간(의견함 7일) · 기기(IP)마다 5분에 200번 · 전체 400MB 넘으면 첨부 거절
"""
import json, os, re, secrets, sys, threading, time, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8097
DIR = os.environ.get("STATE_DIRECTORY", "/var/lib/chlog")
ATT = os.path.join(DIR, "att")
os.makedirs(ATT, exist_ok=True)
ALLOW = {"chkchp-ch-open", "chkchp-daily-5821", "chkchp-ch-vote", "chkchp-ch-sync", "chkchp-ch-idea-x7m2q",
         "chkchp-ch-diag-p4k9", "chkchp-ch-pdzreq-k4r8", "chkchp-ch-pdferr", "chkchp-ch-pdfreq", "chkchp-probe-1217"}
KEEP = {"chkchp-ch-idea-x7m2q": 7 * 86400}
KEEP_DEF = 72 * 3600
MAXMSG, MAXATT, MAXDISK = 64 * 1024, 15 * 1024 * 1024, 400 * 1024 * 1024
LOCK = threading.Lock()
HITS = {}


def now():
    return int(time.time())


def path(topic):
    return os.path.join(DIR, topic + ".jsonl")


def disk():
    t = 0
    for root, _, fs in os.walk(DIR):
        for f in fs:
            try:
                t += os.path.getsize(os.path.join(root, f))
            except OSError:
                pass
    return t


def prune(topic):
    p, lim = path(topic), now() - KEEP.get(topic, KEEP_DEF)
    if not os.path.exists(p):
        return
    keep = []
    for ln in open(p, encoding="utf-8"):
        try:
            if json.loads(ln).get("time", 0) >= lim:
                keep.append(ln)
        except Exception:
            pass
    open(p + ".tmp", "w", encoding="utf-8").writelines(keep)
    os.replace(p + ".tmp", p)
    for f in os.listdir(ATT):
        fp = os.path.join(ATT, f)
        try:
            if os.path.getmtime(fp) < now() - 7 * 86400:
                os.remove(fp)
        except OSError:
            pass


OPEN_RX = re.compile(r"^(.{1,20}) 님이 앱을 열었어요 \(([^()]{1,10})\)$")
OPEN_SEEN, OPEN_DAY = {}, {"d": "", "n": 0}


def notify_open(message):
    """12/18 사용자 「누구누구님이 앱을 열었어요 나오게 해」 — 이 서버가 직접 만든 알림을 주인 폰(ntfy 주제 chkchp-daily-5821)으로 보냄.
       받은 글을 그대로 넘기지 않고: 「이름 님이 앱을 열었어요 (기기)」 꼴만 · 이름·기기를 골라 서버가 문장을 새로 씀 · 같은 사람 10분에 한 번 · 하루 150번까지"""
    m = OPEN_RX.match(message.strip())
    if not m:
        return
    name, dev = re.sub(r"[\r\n]", " ", m.group(1)).strip(), m.group(2).strip()
    t, day = now(), time.strftime("%Y-%m-%d")
    with LOCK:
        if OPEN_DAY["d"] != day:
            OPEN_DAY.update(d=day, n=0)
            OPEN_SEEN.clear()
        if OPEN_DAY["n"] >= 150 or t - OPEN_SEEN.get(name + dev, 0) < 600:
            return
        OPEN_DAY["n"] += 1
        OPEN_SEEN[name + dev] = t

    def go():
        try:
            import urllib.request
            req = urllib.request.Request("https://ntfy.sh/chkchp-daily-5821", data=("%s 님이 앱을 열었어요 (%s)" % (name, dev)).encode("utf-8"),
                                         headers={"User-Agent": "ch-investing-server"}, method="POST")
            urllib.request.urlopen(req, timeout=15).read()
        except Exception:
            pass
    threading.Thread(target=go, daemon=True).start()


def add(topic, message, title="", att=None):
    m = {"id": secrets.token_urlsafe(9), "time": now(), "event": "message", "topic": topic, "message": message}
    if title:
        m["title"] = title[:200]
    if att:
        m["attachment"] = att
    with LOCK:
        with open(path(topic), "a", encoding="utf-8") as f:
            f.write(json.dumps(m, ensure_ascii=False) + "\n")
        if secrets.randbelow(50) == 0:
            prune(topic)
    if topic == "chkchp-daily-5821":
        notify_open(message)
    return m


def since_ts(s):
    s = (s or "").strip()
    if s in ("", "all"):
        return 0
    m = re.fullmatch(r"(\d+)([smhd])", s)
    if m:
        return now() - int(m.group(1)) * {"s": 1, "m": 60, "h": 3600, "d": 86400}[m.group(2)]
    if s.isdigit():
        return int(s)
    return -1   # ntfy 글 번호 — 우리 번호가 아니면 처음부터


class H(BaseHTTPRequestHandler):
    server_version = "chlog"

    def log_message(self, *a):
        pass

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")

    def out(self, code, body, ctype="application/json"):
        b = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(b)

    def limited(self):
        ip = (self.headers.get("X-Forwarded-For") or self.client_address[0]).split(",")[0].strip()
        t = now()
        with LOCK:
            h = [x for x in HITS.get(ip, []) if x > t - 300]
            h.append(t)
            HITS[ip] = h
            if len(HITS) > 5000:
                HITS.clear()
        return len(h) > 200

    def parts(self):
        u = urllib.parse.urlparse(self.path)
        p = u.path
        if not p.startswith("/log"):
            return None, None, {}
        return p[4:].strip("/"), u, urllib.parse.parse_qs(u.query)

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self):
        rest, u, q = self.parts()
        if rest is None:
            return self.out(404, '{"error":"no"}')
        if rest == "ping":
            return self.out(200, '{"ok":true}')
        m = re.fullmatch(r"att/([A-Za-z0-9_-]{6,40})", rest)
        if m:
            fp = os.path.join(ATT, m.group(1))
            if not os.path.exists(fp):
                return self.out(404, '{"error":"no"}')
            return self.out(200, open(fp, "rb").read(), "application/octet-stream")
        m = re.fullmatch(r"([A-Za-z0-9_-]{1,64})/json", rest)
        if not m or m.group(1) not in ALLOW:
            return self.out(404, '{"error":"no"}')
        lim = since_ts((q.get("since") or [""])[0])
        lines = []
        p = path(m.group(1))
        if os.path.exists(p):
            for ln in open(p, encoding="utf-8"):
                try:
                    if json.loads(ln).get("time", 0) >= max(lim, 0):
                        lines.append(ln)
                except Exception:
                    pass
        return self.out(200, "".join(lines), "application/x-ndjson")

    def body(self, cap):
        n = int(self.headers.get("Content-Length") or 0)
        if n > cap:
            return None
        return self.rfile.read(n) if n > 0 else b""

    def do_POST(self):
        self.store()

    def do_PUT(self):
        self.store()

    def store(self):
        rest, u, q = self.parts()
        if rest is None:
            return self.out(404, '{"error":"no"}')
        if self.limited():
            return self.out(429, '{"error":"too many"}')
        if rest == "":   # ntfy 루트 꼴: {"topic","message","title"}
            b = self.body(MAXMSG)
            if b is None:
                return self.out(413, '{"error":"too big"}')
            try:
                j = json.loads(b.decode("utf-8", "replace"))
            except Exception:
                return self.out(400, '{"error":"json"}')
            t = str(j.get("topic") or "")
            if t not in ALLOW:
                return self.out(403, '{"error":"topic"}')
            return self.out(200, json.dumps(add(t, str(j.get("message") or "")[:MAXMSG], str(j.get("title") or "")), ensure_ascii=False))
        t = rest
        if t not in ALLOW:
            return self.out(403, '{"error":"topic"}')
        title = (q.get("title") or [""])[0] or self.headers.get("Title") or self.headers.get("X-Title") or ""
        fn = (q.get("filename") or [""])[0]
        if fn:
            if disk() > MAXDISK:
                return self.out(507, '{"error":"full"}')
            b = self.body(MAXATT)
            if b is None:
                return self.out(413, '{"error":"too big"}')
            aid = secrets.token_urlsafe(12)
            open(os.path.join(ATT, aid), "wb").write(b)
            host = self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or ""
            att = {"name": os.path.basename(fn)[:80], "size": len(b), "url": "https://%s/log/att/%s" % (host, aid)}
            msg = (q.get("message") or [""])[0][:MAXMSG]
            return self.out(200, json.dumps(add(t, msg, title, att), ensure_ascii=False))
        b = self.body(MAXMSG)
        if b is None:
            return self.out(413, '{"error":"too big"}')
        msg = (q.get("message") or [""])[0] or b.decode("utf-8", "replace")
        return self.out(200, json.dumps(add(t, msg[:MAXMSG], title), ensure_ascii=False))


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
