#!/usr/bin/env python3
"""Exercise the packaged preview with real WebGL and the production hostname gate."""
import asyncio
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

DIST = Path(__file__).resolve().parents[2] / "dist"
VISIBLE = "#sz-three-viewmodel"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


async def check(browser, base):
    page = await browser.new_page(viewport={"width": 800, "height": 500}, device_scale_factor=2)
    # Step the real render pass explicitly so the loss/restore events can run
    # without SwiftShader continuously rendering the map and the DPR 2 canvas.
    await page.add_init_script("window.requestAnimationFrame = () => 0")
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    await page.route("https://**/*", lambda route: route.abort())
    await page.goto(base)
    await page.wait_for_selector("#quickPlay")
    assert not any("/viewmodel/" in url for url in requests)
    assert await page.locator(VISIBLE).count() == 0

    await page.goto(base + "?viewmodel=three")
    await page.wait_for_selector(VISIBLE, state="attached")
    assert not await page.locator(VISIBLE).is_visible()
    await page.click("#quickPlay")
    await page.evaluate("render()")
    assert await page.locator(VISIBLE).is_visible()
    report = await page.evaluate("""() => {
      const rifle = curW(me);
      const mesh = gunMeshFor(rifle);
      const originalDraw = draw;
      const originalThree = renderThreeViewmodel;
      let inViewmodel = false;
      let legacyDraws = 0;
      renderThreeViewmodel = (...args) => { inViewmodel = true; return originalThree(...args); };
      draw = item => { if (inViewmodel && item === mesh) legacyDraws++; originalDraw(item); };
      try {
        const canvas = document.querySelector('#sz-three-viewmodel');
        const gl2 = canvas.getContext('webgl2');
        const pixels = new Uint8Array(canvas.width * canvas.height * 4);
        return [0, 1].map(aim => {
          inViewmodel = false;
          adsK = aim;
          render();
          gl2.readPixels(0, 0, canvas.width, canvas.height, gl2.RGBA, gl2.UNSIGNED_BYTE, pixels);
          let count = 0, sumX = 0;
          for (let i = 3; i < pixels.length; i += 4) {
            if (!pixels[i]) continue;
            count++;
            sumX += ((i - 3) / 4) % canvas.width;
          }
          return {count, x: sumX / count, corner: pixels[3], legacyDraws};
        });
      } finally { draw = originalDraw; renderThreeViewmodel = originalThree; adsK = 0; }
    }""")
    hip, ads = report
    assert hip["count"] > 0 and ads["count"] > 0, report
    assert hip["corner"] == ads["corner"] == 0, report
    assert hip["legacyDraws"] == ads["legacyDraws"] == 0, report
    assert ads["x"] < hip["x"], report

    await page.evaluate("swapW(me, 1); render()")
    await page.wait_for_selector(VISIBLE, state="visible")
    await page.evaluate("swapW(me, 0); render()")
    await page.wait_for_selector(VISIBLE, state="visible")
    breacher = await page.evaluate("""() => {
      preT = 0;
      me.w[0] = mkWepL('sg', {}, []);
      const gun = curW(me);
      gun.mag = 2;
      gun.res = 1;
      reload(me);
      tickWeapon(me, WS(gun).rl * .5);
      const original = threeViewmodel.render;
      let sampled;
      threeViewmodel.render = pose => {
        sampled = {rounds: pose.reloadRounds, progress: pose.reloadProgress};
        return original(pose);
      };
      try {
        render();
        const overlay = threeVmWeapon;
        const midReload = gun.mag;
        tickWeapon(me, WS(gun).rl);
        render();
        const afterReload = [gun.mag, gun.res, sampled.rounds];
        me.w[0] = mkWepL('sg', {optic:'reflex'}, []);
        render();
        return {overlay, midReload, afterReload, fallback: threeVmWeapon === null};
      } finally {
        threeViewmodel.render = original;
        me.w[0] = mkWepL('ar', {under:'grip', mag:'ext'}, []);
        render();
      }
    }""")
    assert breacher == {"overlay": "sg", "midReload": 2, "afterReload": [3, 0, 0], "fallback": True}, breacher
    # Preview: the VK-12 also draws in Three.js without its grip (foregrip hidden) and with the fast magazine.
    vk12 = await page.evaluate("""() => Object.fromEntries([['bare', {}], ['fast', {mag:'fast'}], ['grip+fast', {under:'grip', mag:'fast'}],
        ['ext', {mag:'ext'}], ['reflex', {optic:'reflex'}], ['grip', {under:'grip'}]].map(([k, att]) => {
      me.w[0] = mkWepL('ar', att, []); me.wi = 0; render(); return [k, threeVmWeapon];
    }))""")
    assert vk12 == {"bare": "ar", "fast": "ar", "grip+fast": "ar", "ext": "ar", "reflex": None, "grip": "ar"}, vk12
    await page.set_viewport_size({"width": 720, "height": 450})
    await page.evaluate("resize(); render()")
    assert await page.locator(VISIBLE).get_attribute("width") == "1080"
    await page.evaluate("S.gfx = 'low'; resize(); render()")
    assert await page.locator(VISIBLE).get_attribute("width") == "576"
    assert await page.locator(VISIBLE).get_attribute("height") == "360"

    await page.evaluate("""() => new Promise(resolve => {
      const canvas = document.querySelector('#sz-three-viewmodel');
      window.loseOverlay = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      canvas.addEventListener('webglcontextlost', resolve, {once: true});
      window.loseOverlay.loseContext();
    })""")
    await page.wait_for_selector(VISIBLE, state="hidden")
    assert await page.evaluate("""() => {
      const mesh = gunMeshFor(curW(me));
      const originalDraw = draw;
      const originalThree = renderThreeViewmodel;
      let inViewmodel = false;
      let drewLegacy = false;
      renderThreeViewmodel = (...args) => { inViewmodel = true; return originalThree(...args); };
      draw = item => { if (inViewmodel && item === mesh) drewLegacy = true; originalDraw(item); };
      try { render(); return drewLegacy; }
      finally { draw = originalDraw; renderThreeViewmodel = originalThree; }
    }""")
    await page.evaluate("""() => new Promise(resolve => {
      document.querySelector('#sz-three-viewmodel').addEventListener('webglcontextrestored', resolve, {once: true});
      window.loseOverlay.restoreContext();
    })""")
    await page.evaluate("render()")
    await page.wait_for_selector(VISIBLE, state="visible")

    await page.route("**/viewmodel/szd-breacher.glb", lambda route: route.abort())
    await page.goto(base + "?viewmodel=three")
    await page.wait_for_selector(VISIBLE, state="attached")
    await page.click("#quickPlay")
    assert not await page.evaluate("threeViewmodel.hasBreacher")
    await page.evaluate("me.w[0] = mkWepL('sg', {}, []); render()")
    assert not await page.locator(VISIBLE).is_visible()
    await page.evaluate("me.w[0] = mkWepL('ar', {under:'grip',mag:'ext'}, []); render()")
    assert await page.locator(VISIBLE).is_visible()
    await page.unroute("**/viewmodel/szd-breacher.glb")
    await page.route("**/viewmodel/szd-kestrel-v7.glb", lambda route: route.abort())
    await page.goto(base + "?viewmodel=three")
    await page.click("#quickPlay")
    assert await page.evaluate("state === 'play'")
    assert await page.locator(VISIBLE).count() == 0

    for host in ("strike-zone-delta.vercel.app", "strike-zone-git-main-corvea-os.vercel.app"):
        url = f"https://{host}/"
        async def serve_release(route):
            from urllib.parse import urlsplit
            path = urlsplit(route.request.url).path
            if path == "/":
                await route.fulfill(path=DIST / "index.html")
            elif path.startswith("/viewmodel/"):
                await route.fulfill(path=DIST / path.lstrip("/"))
            else:
                await route.abort()
        await page.route(f"https://{host}/**", serve_release)
        requests.clear()
        await page.goto(url)
        await page.wait_for_selector(VISIBLE, state="attached")
        await page.click("#quickPlay")
        await page.evaluate("render()")
        assert await page.locator(VISIBLE).is_visible()
        # The live game now loads the full roster: the sidearm, Hornet and Breacher models are requested.
        assert all(any(asset in requested for requested in requests) for asset in
                   ("szd-sidearm-p9.glb", "szd-hornet-smg.glb", "szd-breacher.glb")), requests
        await page.wait_for_function("threeViewmodel && threeViewmodel.hasSidearm")
        await page.evaluate("swapW(me, 1); render()")
        assert await page.locator(VISIBLE).is_visible()
        # The VK-12 with or without its grip, and with the fast magazine, stays on Three.js.
        for att in ("{}", "{mag:'fast'}", "{under:'grip',mag:'fast'}", "{under:'grip'}"):
            await page.evaluate(f"me.w[0] = mkWepL('ar', {att}, []); me.wi = 0; render()")
            assert await page.locator(VISIBLE).is_visible(), att
        requests.clear()
        await page.goto(url + "?viewmodel=legacy")
        await page.wait_for_selector("#quickPlay")
        assert not any("/viewmodel/" in requested for requested in requests)
        assert await page.locator(VISIBLE).count() == 0

    assert not errors, errors


async def main():
    if not (DIST / "viewmodel/three.module.min.js").is_file():
        raise SystemExit("Run VERCEL_ENV=preview sh deploy.sh first.")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=DIST)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            async with async_playwright() as playwright:
                browser = await playwright.chromium.launch(
                    args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                )
                await check(browser, f"http://127.0.0.1:{server.server_port}/")
                await browser.close()
        finally:
            server.shutdown()
    print("Viewmodel browser checks passed")


if __name__ == "__main__":
    asyncio.run(main())
