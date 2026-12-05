import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page()
        await pg.goto("file://" + __import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__file__), "cv.html")) + "", wait_until="load"); await pg.wait_for_timeout(500)
        await pg.pdf(path=sys.argv[1], format="A4", print_background=True, prefer_css_page_size=True)
        await b.close()
asyncio.run(main())
