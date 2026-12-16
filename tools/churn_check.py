"""🌀 큰 칸 「빠졌다 다시 붙기」 점검 (12/16 사용자 「여기서 밑으로 스크롤 안 된다 · 기본적인 거 좀 잘 하자」)
   원인 종류: 두 파일이 같은 자리를 서로 뺏거나(0.2초마다 옮기기), 칸을 통째로 다시 쓰며 다른 파일이 끼운 큰 칸까지 지움
   → 아이폰은 손가락 밑 칸이 문서에서 빠지는 순간 스크롤을 멈춤. 탭마다 열고 10초 동안
     ① 글자 3,000자 넘는 큰 칸이 빠진 횟수 ② 문서 높이가 500px 넘게 줄었다 돌아온 횟수를 셈 — 둘 다 0이어야 정상(자료 도착 첫 몇 번 제외)
   사용: python3 tools/churn_check.py [home,market,...]   결과 0 아니면 exit 1"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABS = (sys.argv[1] if len(sys.argv) > 1 else "home,market,sector,flow,divc,bond,fund,els,prop,feed,send,lab").split(",")
SEED = """try{var t=Date.now()-7200e3;localStorage.setItem('seen1216',JSON.stringify({prev:null,cur:{t:t,asof:'2000-01-01',m:{},q:[],cup:null,cn:[]}}));localStorage.setItem('pb_open',JSON.stringify({f:true}))}catch(e){}"""
WATCH = """window.__ch={big:0,drop:0,who:[]};var lh=document.documentElement.scrollHeight;
new MutationObserver(function(ms){ms.forEach(function(m){[].forEach.call(m.removedNodes,function(n){if(n.nodeType==1&&(n.textContent||'').length>3000){__ch.big++;if(__ch.who.length<5)__ch.who.push((n.id?'#'+n.id:'')+'.'+String(n.className).slice(0,30)+' ← '+(m.target.id?'#'+m.target.id:m.target.className&&String(m.target.className).slice(0,30)));}})})}).observe(document.body,{childList:true,subtree:true});
setInterval(function(){var h=document.documentElement.scrollHeight;if(h<lh-500)__ch.drop++;lh=h;},100);"""
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome") if os.path.exists("/usr/bin/google-chrome") else await p.chromium.launch()
        for tab in TABS:
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            await ctx.add_init_script(SEED)
            pg = await ctx.new_page()
            async def route(r):
                u = r.request.url
                m = re.search(r"daily-app/(?:main|refs/heads/main)/(.+?)(\?|$)", u) or re.search(r"//app/(.*?)(\?|#|$)", u)
                if m:
                    f = os.path.join(APP, m.group(1) or "index.html")
                    return await (r.fulfill(path=f) if os.path.isfile(f) else r.fulfill(status=404, body=""))
                return await r.fulfill(status=404, body="")
            await ctx.route("**/*", route)
            await pg.goto("http://app/index.html#" + tab); await pg.wait_for_timeout(9000)
            await pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight/2)")
            await pg.evaluate(WATCH); await pg.wait_for_timeout(10000)
            r = await pg.evaluate("__ch"); ok = r["big"] == 0 and r["drop"] == 0; bad += (not ok)
            print(("✅" if ok else "❌"), tab, "큰 칸 빠짐", r["big"], "· 높이 급감", r["drop"], " ".join(r["who"]))
            await ctx.close()
    sys.exit(1 if bad else 0)
asyncio.run(main())
