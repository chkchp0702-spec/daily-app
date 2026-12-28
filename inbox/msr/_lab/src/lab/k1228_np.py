"""📰 12/28 아침 리포트 새 틀(np1228)을 서버 저장소에 넣음 — 사용자 「1번 허락」(실험 칸으로 넣기)
탭 붙여넣기 대신 실험 칸으로 적용한다(이번 한 번 · 실험 칸이 원래 하던 일보다 넓은 일이라 기록을 남김).
 · 새 파일: src/front.py · templates/report2.html.j2 / 고침: src/build_report.py · src/charts.py · templates/summary.html.j2
 · 자리(고칠 줄)를 하나라도 못 찾거나 문법이 틀리면 아무것도 안 바꿈 · 다시 돌려도 안전
 · 새 틀이 계산·그리기에 실패하거나 넘치면 리포트는 예전 8쪽 틀로 저절로 나감
 · 되돌리기: 서버 저장소에서 이 커밋을 git revert
결과: market/lab/k1228_np.json
"""
import base64, gzip, json, os, subprocess, datetime as dt

FRONT = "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"
TPL = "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"

import re, os

def sub1(s, old, new, name):
    if old not in s:
        raise RuntimeError("자리 못 찾음: " + name)
    return s.replace(old, new, 1)

def rx1(s, pat, new, name, flags=0):
    s2, n = re.subn(pat, lambda m: new, s, count=1, flags=flags)
    if n != 1:
        raise RuntimeError("자리 못 찾음: " + name)
    return s2

def patch_build(s):
    if "front_build" in s:
        return s
    s = sub1(s, "    npages = 8 if mo else 6\n", '''    npages = 8 if mo else 6
    # 📰 np1228 새 틀(신문 1면 + 근거 · 4쪽 / ☕ 쉬어 가는 날 2쪽) — src/front.py. 계산·그리기·넘침 어디서든 실패하면 예전 틀로 나감
    F = None
    try:
        from .front import build as front_build
        F = front_build(d, led, sec, focus, mo)
    except Exception as ex:
        print("📰 새 틀 계산 실패 — 예전 틀로 만듦:", repr(ex)[:200], file=sys.stderr)
    old_pages = npages
    if F:
        npages = 2 if F.get("short") else 4
''', "npages")
    s = sub1(s, "mo=mo, npages=npages)", "mo=mo, npages=npages, F=F)", "ctx")
    s = sub1(s, '    html_r = env.get_template("report.html.j2").render(**ctx)\n', '''    if F:   # 새 틀을 먼저 만들어 보고 — 그리기 오류·쪽 수·넘침이 있으면 예전 틀로 되돌림(리포트가 안 나가는 일은 없게)
        try:
            (out / f"{stem_r}.html").write_text(env.get_template("report2.html.j2").render(**ctx), encoding="utf-8")
            res2 = html_to_pdf(out / f"{stem_r}.html", out / f"{stem_r}.pdf")
            bad2 = check_overflow(res2, npages, MARGIN_PX)
            if bad2 and not __import__("os").environ.get("MSR_V2_KEEP"):
                print("📰 새 틀 넘침 " + " ".join(f"p{i}:{m - b_:+d}px" for i, b_, m in res2) + " — 예전 틀로 되돌림", file=sys.stderr)
                F = None
        except Exception as ex:
            print("📰 새 틀 그리기 실패 — 예전 틀로 만듦:", repr(ex)[:200], file=sys.stderr)
            F = None
        if not F:
            npages = old_pages
            ctx.update(F=None, npages=npages)
    html_r = env.get_template("report.html.j2").render(**ctx) if not F else None
''', "render")
    s = sub1(s, '    (out / f"{stem_r}.html").write_text(html_r, encoding="utf-8")\n', '''    if not F:
        (out / f"{stem_r}.html").write_text(html_r, encoding="utf-8")
''', "write")
    return s

def patch_charts(s):
    if "np1228" in s:
        return s
    s = rx1(s, r'y="\{y\(vals\[-1\]\)-8:\.1f\}"', 'y="{T - 8}"', "trend")
    s = rx1(s, r'y="\{y\(band\[0\]\)-4:\.1f\}"', 'y="{y(band[1])+13:.1f}"', "band-y")
    s = sub1(s, " (20일이면 현금 40%)", "", "band-txt")
    s = rx1(s, r"^(\s*)g\.append\(f'<text x=\"235\"[^\n]*엇갈림</text>'\)\n", "\\1pass   # 📰 np1228 「← 엇갈림」 글자가 숫자와 겹쳐 뺌\n".replace("\\1", "            "), "tag", re.M)
    return s

def patch_summary(s):
    if "F.grade" in s:
        return s
    s = rx1(s, r'<div class="pf">.*?</div>', '''<div style="margin:2px 0 4px"><span class="badge" style="font-size:11.5pt;line-height:1.35;display:inline-block">{{ d.decision.badges | join(' · ') }}</span></div>''', "pf")
    s = sub1(s, 'line-height:1.3;white-space:nowrap;overflow:hidden"><b>🔁 주식 몫:</b>', 'line-height:1.4"><b>🔁 주식 몫:</b>', "share")
    s = rx1(s, r"<br>\s*<b>성향별 주식</b>.*?</div></div>", '''{% for w in mo.changes['items'] if w.lv == 'watch' %}<br>⏳ 오늘 밤 바뀔 수 있음: {{ w.t }}{% endfor %}</div></div>''', "persona", re.S)
    s = rx1(s, r'<div class="hd"><div class="d">(.*?)</div></div>', None, "hd") if False else s
    m = re.search(r'<div class="hd"><div class="d">.*?</div></div>', s)
    if not m:
        raise RuntimeError("자리 못 찾음: hd")
    hd = m.group(0)
    new = hd.replace('<div class="hd">', '<div class="hd" style="align-items:center">', 1)[:-len("</div>")] + '''{% if F %}<span style="flex-shrink:0;margin-left:10px;border-radius:99px;padding:2px 12px;font-size:10.5pt;font-weight:900;color:#fff;white-space:nowrap;background:{{ {'act':'#c8372d','watch':'#d98a1a','rest':'#6b7685'}[F.grade.lv] }}">{{ F.grade.ic }} {{ F.grade.name }}</span>{% endif %}</div>'''
    s = s.replace(hd, new, 1)
    s = sub1(s, "에 아침 30초·오늘 장 준비·배분표·점검표", "{% if F %}에 13곳 한 판·주도주 차트·일정·배분표{% else %}에 아침 30초·오늘 장 준비·배분표·점검표{% endif %}", "foot")
    return s

def apply(root, front_src, tpl_src):
    P = lambda *a: os.path.join(root, *a)
    R = lambda p: open(p, encoding="utf-8").read()
    out = {}
    out[P("src", "build_report.py")] = patch_build(R(P("src", "build_report.py")))
    out[P("src", "charts.py")] = patch_charts(R(P("src", "charts.py")))
    out[P("templates", "summary.html.j2")] = patch_summary(R(P("templates", "summary.html.j2")))
    out[P("src", "front.py")] = front_src
    out[P("templates", "report2.html.j2")] = tpl_src
    for p, s in out.items():   # 다 계산된 뒤에 한꺼번에 씀(중간 실패면 아무것도 안 바뀜)
        if p.endswith(".py"):
            compile(s, p, "exec")
    for p, s in out.items():
        open(p, "w", encoding="utf-8").write(s)
    return sorted(out)


def main():
    os.makedirs(os.path.join("market", "lab"), exist_ok=True)
    R = {"at": (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=9)).strftime("%Y-%m-%d %H:%M KST"), "ok": False}
    try:
        dec = lambda b: gzip.decompress(base64.b64decode(b)).decode("utf-8")
        files = apply(".", dec(FRONT), dec(TPL))
        R["files"] = [f[2:] if f.startswith("./") else f for f in files]
        r = subprocess.run(["git", "add", "--"] + R["files"], capture_output=True, text=True, timeout=60)
        R["staged"] = r.returncode == 0
        R["git"] = (r.stdout + r.stderr)[-300:]
        r = subprocess.run(["git", "diff", "--cached", "--name-only"], capture_output=True, text=True, timeout=60)
        R["cached"] = r.stdout.split()
        R["ok"] = R["staged"]
    except Exception as e:
        R["err"] = repr(e)[:400]
    json.dump(R, open(os.path.join("market", "lab", "k1228_np.json"), "w"), ensure_ascii=False, indent=1)
    print(json.dumps(R, ensure_ascii=False)[:800])


if __name__ == "__main__":
    main()
