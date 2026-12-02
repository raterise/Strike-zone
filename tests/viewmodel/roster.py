#!/usr/bin/env python3
"""Exercise all selectable base viewmodels in the packaged Three.js preview."""

import asyncio
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.async_api import async_playwright

DIST = Path(__file__).resolve().parents[2] / "dist"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


async def verify(browser, url):
    page = await browser.new_page(viewport={"width": 960, "height": 540})
    await page.add_init_script("window.requestAnimationFrame = () => 0; window.__noPause = 1")
    await page.route("https://**/*", lambda route: route.abort())
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.goto(url + "?viewmodel=three")
    await page.wait_for_selector("#sz-three-viewmodel", state="attached")
    await page.click("#quickPlay")
    report = await page.evaluate("""() => {
      preT = 0;
      me.prot = 1e9;
      players = [me];
      const originalDraw = draw;
      const originalThree = renderThreeViewmodel;
      let viewmodelPass = false, legacy = 0;
      renderThreeViewmodel = (...args) => { viewmodelPass = true; return originalThree(...args); };
      draw = mesh => {
        if (viewmodelPass && mesh === gunMeshFor(curW(me))) legacy++;
        originalDraw(mesh);
      };
      const frame = () => {
        legacy = 0;
        viewmodelPass = false;
        render();
        return {id: threeVmWeapon, legacy};
      };
      try {
        return Object.keys(WEP).map(id => {
          const gun = mkWepL(id, id === 'ar' ? {under:'grip'} : {}, []);
          me.w[0] = gun;
          me.wi = 0;
          recoil = 0;
          adsK = 0;
          const idle = frame();
          const scoped = !!sightW(gun).scope;
          const meleeWeapon = !!WS(gun).melee;
          let aimIn = null, settled = null, reloadFrames = [];
          if (meleeWeapon) {
            meleeT = .18;
            reloadFrames.push(frame());
            meleeT = 0;
          } else {
            adsK = .77;
            aimIn = frame();
            adsK = 1;
            settled = frame();
            adsK = 0;
            gun.mag = Math.max(0, WS(gun).mag - 2);
            gun.res = Math.max(3, gun.res);
            for (const stage of [.15, .33, .49, .68, .9]) {
              gun.rl = WS(gun).rl * (1-stage);
              reloadFrames.push(frame());
            }
            gun.rl = 0;
          }
          return {id, scoped, meleeWeapon, idle, aimIn, settled, reloadFrames, recovered: frame()};
        });
      } finally { draw = originalDraw; renderThreeViewmodel = originalThree; }
    }""")
    assert len(report) == 28, report
    assert all(row["id"] != "knux" for row in report), report
    for row in report:
        expected = {"id": row["id"], "legacy": 0}
        assert row["idle"] == row["recovered"] == expected, row
        assert all(frame == expected for frame in row["reloadFrames"]), row
        if not row["meleeWeapon"]:
            assert row["aimIn"] == expected, row
            assert row["settled"] == ({"id": None, "legacy": 0} if row["scoped"] else expected), row
    saved_melee = await page.evaluate("""() => {
      const previous = {cls: S.cls, classes: S.classes};
      try {
        S.cls = 'c0';
        S.classes = [{...DEF_CLASSES[0], mel:'knux'}];
        applyLoadout(me);
        return {equipped: me.w[2].id, selectable: MELEES.includes('knux')};
      } finally {
        Object.assign(S, previous);
      }
    }""")
    assert saved_melee == {"equipped": "kn", "selectable": False}, saved_melee
    pistols = await page.evaluate("""() => {
      const originalRender = renderThreeViewmodel;
      const originalRandom = Math.random;
      let matrix;
      const frame = () => {
        render();
        return {camera: [camY, camP], model: matrix};
      };
      renderThreeViewmodel = (weapon, scoped, pose, ...args) => {
        matrix = Array.from(pose);
        return originalRender(weapon, scoped, pose, ...args);
      };
      Math.random = () => .75;
      try {
        return ['pis','rev','mpis','bpis','smg2'].flatMap(id => [0, 1].map(aim => {
          const gun = me.w[0] = mkWepL(id, {}, []);
          adsK = aim;
          recoil = 0;
          const before = frame();
          const first = fire(me);
          const firstImpact = tracers.at(-1).b;
          const kicked = frame();
          T += gun.cd;
          gun.cd = 0;
          const settled = frame();
          const second = fire(me);
          return {id, aim, first, second, before, kicked, settled, firstImpact,
                  secondImpact: tracers.at(-1).b, recoil};
        }));
      } finally {
        renderThreeViewmodel = originalRender;
        Math.random = originalRandom;
      }
    }""")
    for shot in pistols:
        assert shot["first"] and shot["second"], shot
        assert shot["kicked"]["camera"] == shot["before"]["camera"], shot
        assert shot["kicked"]["model"] != shot["before"]["model"], shot
        assert shot["settled"] == shot["before"], shot
        assert shot["firstImpact"] == shot["secondImpact"] and shot["recoil"] == 0, shot
    crossbow = await page.evaluate("""() => {
      const previousMode = S.scopeMode;
      try {
        adsK = 1;
        return [{}, {laser:'tac'}].flatMap(attachments => {
          const weapon = me.w[0] = mkWepL('xbow', attachments, []);
          return ['pip', 'full'].map(mode => {
            S.scopeMode = mode;
            render();
            return {overlay: threeVmWeapon, laser: attOn(weapon, 'laser'),
                    scoped: !!sightW(weapon).scope, reticle: sightW(weapon).ret,
                    pip: !!pipState(1), zoom: WS(weapon).zoom};
          });
        });
      } finally {
        S.scopeMode = previousMode;
      }
    }""")
    for row in crossbow:
        assert not row["scoped"] and not row["pip"] and row["reticle"] == 0, row
        assert row["zoom"] == 1.3, row
    assert [row["overlay"] for row in crossbow] == ["xbow", "xbow", None, None], crossbow
    assert [row["laser"] for row in crossbow] == [None, None, "tac", "tac"], crossbow
    await page.evaluate("me.w[0] = mkWepL('ar2', {optic:'reflex'}, []); adsK=0; render()")
    assert await page.evaluate("threeVmWeapon === null")
    await page.route("**/viewmodel/szd-wasp-9.glb", lambda route: route.abort())
    await page.reload()
    await page.wait_for_selector("#sz-three-viewmodel", state="attached")
    await page.click("#quickPlay")
    await page.evaluate("me.w[0] = mkWepL('smg2', {}, []); render()")
    assert await page.evaluate("threeVmWeapon === null")
    await page.evaluate("me.w[0] = mkWepL('ar2', {}, []); render()")
    assert await page.evaluate("threeVmWeapon === 'ar2'")
    assert not errors, errors
    await page.close()


async def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=DIST)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            async with async_playwright() as playwright:
                browser = await playwright.chromium.launch(
                    args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                )
                await verify(browser, f"http://127.0.0.1:{server.server_port}/")
                await browser.close()
        finally:
            server.shutdown()
    print("All 28 selectable viewmodels, pistol recoil, and old melee loadouts passed the local browser check")


if __name__ == "__main__":
    asyncio.run(main())
