"""📮 12/17 앱 기록 읽기 — ntfy.sh 가 웹페이지에서 보낸 글을 막은 뒤(12/16 밤~) 앱은 기록을 오라클 서버 기록 칸(/log/ · ops/chlog.py)에 쌓음.
   ntfy 에서 읽던 곳은 이 함수로 바꾸면 「ntfy + 서버 기록 칸」을 합쳐서 같은 꼴(한 줄에 JSON 하나)로 돌려줌. 한쪽이 안 돼도 다른 쪽은 그대로.
   from ntsrc import both   →   txt = both("https://ntfy.sh/<주제>/json?poll=1&since=14h")"""
import re
import urllib.request

SRV = "https://168-110-49-71.sslip.io/log/"


def _get(url, timeout):
    req = urllib.request.Request(url, headers={"User-Agent": "ch-investing-reader"})
    return urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", errors="ignore")


def both(url, timeout=60):
    out, err = [], []
    try:
        out.append(_get(url, timeout))
    except Exception as e:
        err.append(e)
    m = re.match(r"^https://ntfy\.sh/(.+)$", url)
    if m:
        try:
            out.append(_get(SRV + m.group(1), timeout))
        except Exception as e:
            err.append(e)
    if not out and err:
        raise err[0]
    return "\n".join(x.strip("\n") for x in out if x)
