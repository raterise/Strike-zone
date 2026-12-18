#!/usr/bin/env python3
"""Exercise W release while the online match keeps ticking, without contacting a relay."""

import asyncio
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]


async def check(browser, url):
    page = await browser.new_page()
    await page.add_init_script("window.requestAnimationFrame = () => 0; window.__noPause = 1")
    await page.route("https://**/*", lambda route: route.abort())
    await page.goto(url)
    await page.evaluate("qpRoll=()=>({mode:'ffa',map:'ashfall'})")
    await page.click("#quickPlay")
    results = await page.evaluate("""() => {
      const originalSend = netSend;
      let sends = 0;
      netSend = packet => { if (packet.t === 'p') sends++; };
      const reset = () => {
        preT = 0;
        paused = false;
        NET.on = NET.inMatch = NET.host = true;
        Object.assign(me, {
          x: -22, z: -3, y: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0,
          ground: true, dead: false, sprint: false, slideT: 0, mantle: null, crouch: false,
        });
        players = [me];
        clearPlayInput();
        adsK = 0;
      };
      const key = (type, code, repeat = false) =>
        dispatchEvent(new KeyboardEvent(type, {code, repeat}));
      const step = frames => { for (let i = 0; i < frames; i++) update(1/60); };
      try {
        reset();
        key('keydown', 'KeyW');
        key('keydown', 'KeyD');
        step(12);
        const moving = me.vx > .5 && me.vz < -.5;
        const releasedAt = {x: me.x, z: me.z};
        key('keyup', 'KeyW');
        key('keydown', 'KeyW', true);
        step(12);
        const strafe = {moving, forward: releasedAt.z - me.z, right: me.x - releasedAt.x};
        reset();
        Object.defineProperty(document, 'pointerLockElement', {configurable: true, value: null});
        key('keydown', 'KeyW');
        step(12);
        key('keydown', 'Escape');
        key('keydown', 'KeyW', true);
        const pausedAt = {z: me.z, time: T, sends};
        step(60);
        const pause = {live: T > pausedAt.time && sends > pausedAt.sends,
          forward: pausedAt.z - me.z, held: !!keys.KeyW, paused};
        reset();
        key('keydown', 'KeyW');
        step(12);
        const blurredAt = me.z;
        dispatchEvent(new Event('blur'));
        key('keydown', 'KeyW', true);
        step(60);
        const blur = {forward: blurredAt - me.z, held: !!keys.KeyW};
        key('keydown', 'KeyW');
        step(12);
        const freshPress = blurredAt - me.z;
        return {strafe, pause, blur, freshPress};
      } finally {
        netSend = originalSend;
      }
    }""")
    assert results["strafe"]["moving"], results
    assert abs(results["strafe"]["forward"]) < .001 and results["strafe"]["right"] > .1, results
    assert results["pause"]["paused"] and results["pause"]["live"] and not results["pause"]["held"], results
    assert abs(results["pause"]["forward"]) < .001, results
    assert not results["blur"]["held"] and abs(results["blur"]["forward"]) < .001, results
    assert results["freshPress"] > .1, results
    await page.close()


async def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            async with async_playwright() as playwright:
                browser = await playwright.chromium.launch(
                    args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                )
                await check(browser, f"http://127.0.0.1:{server.server_port}/index.html")
                await browser.close()
        finally:
            server.shutdown()
    print("Multiplayer input checks passed")


if __name__ == "__main__":
    asyncio.run(main())
