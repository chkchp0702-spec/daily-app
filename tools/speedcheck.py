"""⚡ 12/7 실제 앱(github.io)·실제 서버로 「처음 켤 때」 재기 — 휴대폰 흉내(390px·CPU 4배 느림) · 처음/두 번째 열기
결과: archive/x/speedcheck.json (첫 화면 큰 칸 채워진 시각 · 오래 걸린 자료 · 실패한 자료)"""
import asyncio, json, time, os, sys
from playwright.async_api import async_playwright
URL = "https://chkchp0702-spec.github.io/daily-app/#home"
async def visit(ctx, label, out):
    pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg)
    await cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    fails = []
    pg.on("requestfailed", lambda r: fails.append([r.url[:120], r.failure]))
    pg.on("response", lambda r: fails.append([r.url[:120], r.status]) if r.status >= 400 else None)
    t0 = time.time(); await pg.goto(URL, wait_until="commit"); m = {}
    for i in range(200):
        await pg.wait_for_timeout(250)
        try:
            st = await pg.evaluate("()=>({sk:document.querySelectorAll('.skel,.sk,[class*=skel]').length, hero:!!document.querySelector('#sayhero .say-head'), pb:!!document.querySelector('.pb3'), txt:((document.getElementById('main')||{}).innerText||'').length})")
        except Exception: continue
        t = round(time.time() - t0, 2)
        for k in ("hero", "pb"):
            if st[k] and k not in m: m[k] = t
        if st["txt"] > 300 and "text" not in m: m["text"] = t
        if "hero" in m and t > m["hero"] + 3: break
    res = await pg.evaluate("""()=>performance.getEntriesByType('resource').map(x=>[x.name.slice(0,140),Math.round(x.startTime),Math.round(x.duration),x.transferSize||0,x.initiatorType])""")
    nav = await pg.evaluate("()=>{const n=performance.getEntriesByType('navigation')[0];return n?{ttfb:Math.round(n.responseStart),dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd)}:{}}")
    slow = sorted([r for r in res if r[4] in ("fetch", "xmlhttprequest")], key=lambda r: -r[2])[:25]
    scripts = sorted([r for r in res if r[4] == "script"], key=lambda r: -r[2])[:10]
    out[label] = {"marks": m, "nav": nav, "n_res": len(res), "slow_fetch": slow, "slow_script": scripts, "fails": fails[:40], "sw": await pg.evaluate("()=>!!(navigator.serviceWorker&&navigator.serviceWorker.controller)")}
    print(label, m, nav, "fails", len(fails)); [print("   ", r) for r in slow[:12]]
    await pg.close()
async def main():
    out = {"at": time.strftime("%Y-%m-%d %H:%M:%S")}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-dev-shm-usage","--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=3, is_mobile=True, has_touch=True, locale="ko-KR", timezone_id="Asia/Seoul",
                                  user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        await ctx.add_init_script("try{localStorage.setItem('seen_tour','1')}catch(e){}")
        for lb in ("first", "second", "third"):
            try:
                await visit(ctx, lb, out)
            except Exception as e:
                out[lb] = {"error": str(e)[:300]}; print(lb, "오류", str(e)[:200])
            await asyncio.sleep(3)
        await b.close()
    os.makedirs("archive/x", exist_ok=True)
    json.dump(out, open("archive/x/speedcheck.json", "w"), ensure_ascii=False, indent=1)
asyncio.run(main())
