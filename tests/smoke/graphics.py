#!/usr/bin/env python3
"""Exercise the graphics selector, saved preference and render paths in Chrome."""

import asyncio
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


async def check(browser, url, dpr):
    page = await browser.new_page(viewport={"width": 800, "height": 500}, device_scale_factor=dpr)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.add_init_script("window.requestAnimationFrame = () => 0")
    await page.route("https://**/*", lambda route: route.abort())
    await page.goto(url)

    async def select(quality):
        await page.locator(f'#gfx [data-v="{quality}"]').click()
        assert await page.locator(f'#gfx [data-v="{quality}"]').get_attribute("aria-pressed") == "true"

    await page.click('#menu button[data-t="settings"]')
    await page.click('#setTabs [data-st="gfx"]')
    await select("medium")
    assert await page.evaluate("JSON.parse(localStorage.getItem(KEY)).gfxUser === true")
    await page.reload()
    await page.click('#menu button[data-t="settings"]')
    await page.click('#setTabs [data-st="gfx"]')
    assert await page.locator('#gfx [data-v="medium"]').get_attribute("aria-pressed") == "true"
    widths = {"high": 800 if dpr == 1 else 1200, "medium": 720 if dpr == 1 else 800, "low": 640}
    for quality in ("medium", "high", "low", "medium"):
        await select(quality)
        result = await page.evaluate("""() => {
          let passes = 0;
          const blur = fxQuad;
          fxQuad = program => { if (program === FX.blur) passes++; blur(program); };
          try {
            render();
            return {width: C.width, hud: OV.width, fx: FX.on, passes,
              dynamic: !!FX.sD, staticWidth: FX.sS?.w,
              shadows: gl.getUniform(prog, U.uShOn), error: gl.getError()};
          } finally { fxQuad = blur; }
        }""")
        assert result["width"] == widths[quality] and result["hud"] == 800 * dpr, result
        assert result["fx"] == (quality != "low") and result["error"] == 0, result
        assert result["passes"] == {"high": 4, "medium": 2, "low": 0}[quality], result
        assert result["shadows"] == {"high": 2, "medium": 1, "low": 0}[quality], result
        if quality == "medium":
            assert not result["dynamic"] and result["staticWidth"] == 2048, result
        if quality == "high":
            assert result["dynamic"] and result["staticWidth"] >= 2048, result

    await page.click("#setOk")
    await page.click("#quickPlay")
    assert await page.evaluate("state === 'play' && S.gfx === 'medium'")
    for scope in ("pip", "full"):
        result = await page.evaluate("""scope => {
          preT = 0;
          S.scopeMode = scope;
          me.w[0] = mkWepL('snp2', {optic:'thermal'}, []);
          me.wi = 0;
          me.dead = false;
          adsK = 1;
          render();
          scopeOv();
          return {thermal: !!WS(curW(me)).thermal, fx: FX.on, error: gl.getError()};
        }""", scope)
        assert result == {"thermal": True, "fx": True, "error": 0}, result
    assert not errors, errors
    await page.close()


async def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            async with async_playwright() as playwright:
                browser = await playwright.chromium.launch(
                    args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                )
                for dpr in (1, 2):
                    await check(browser, f"http://127.0.0.1:{server.server_port}/", dpr)
                await browser.close()
        finally:
            server.shutdown()
    print("Graphics settings browser checks passed")


if __name__ == "__main__":
    asyncio.run(main())
