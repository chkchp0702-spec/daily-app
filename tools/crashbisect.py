"""⚡ 12/7 실제 자료로 열면 페이지가 죽는 원인 찾기 — 같은 저장소의 여러 판(폴더)을 로컬로 띄우고(자료는 실제 서버·원본) 죽는지·첫 화면 시각"""
import asyncio, sys, time, subprocess, json
from playwright.async_api import async_playwright
async def run(name, port):
    srv = subprocess.Popen(["python3", "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=name, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--disable-dev-shm-usage", "--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR", timezone_id="Asia/Seoul", service_workers="block")
        await ctx.add_init_script("try{localStorage.setItem('seen_tour','1')}catch(e){}")
        pg = await ctx.new_page(); crashed = []; logs = []
        pg.on("crash", lambda: crashed.append(round(time.time() - t0, 1)))
        pg.on("console", lambda m: logs.append(m.text[:160]) if m.type in ("error", "warning") else None)
        t0 = time.time(); await pg.goto("http://127.0.0.1:%d/index.html#home" % port, wait_until="commit"); hero = None; last = None
        for i in range(60):
            try:
                await pg.wait_for_timeout(500)
                st = await pg.evaluate("()=>[!!document.querySelector('#sayhero .say-head'), performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0, document.getElementsByTagName('*').length, (window.__moStat||{}).calls]")
                last = st
                if st[0] and hero is None: hero = round(time.time() - t0, 1)
            except Exception as e:
                break
        print(name, "죽음" if crashed else "정상", crashed, "첫화면", hero, "마지막", last, "경고", logs[-6:], flush=True)
        await b.close()
    srv.terminate()
async def main():
    for i, n in enumerate(sys.argv[1:]):
        await run(n, 8700 + i)
asyncio.run(main())
