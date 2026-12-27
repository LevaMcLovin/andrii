"""Check the actual generated file with a browser and an outbound network block."""
import os
from pathlib import Path
import sys
from playwright.sync_api import expect
from local_site import ROOT, browser_start, sync_playwright

def check(browser,path):
    for size in ((390,844),(1366,900)):
        context=browser.new_context(viewport=dict(zip(["width","height"],size)),service_workers="block")
        blocked,errors=[],[]
        def reject(route):
            blocked.append(route.request.resource_type)
            route.abort()
        context.route("http://**/*",reject)
        context.route("https://**/*",reject)
        p=context.new_page()
        p.set_default_timeout(5000)
        p.on("pageerror",lambda err:errors.append(str(err)[:120]))
        p.on("console",lambda m:errors.append(m.text[:90]) if m.type=="error" else None)
        p.goto(path.resolve().as_uri())
        p.locator("#introLM button").click()
        expect(p.locator("#account")).to_be_hidden()
        expect(p.locator("#toolsNav")).to_be_hidden()
        expect(p.locator("[data-game]")).to_have_count(3)
        p.locator("[data-game=beacons] .play").click()
        p.locator("#hint").click()
        expect(p.locator("#moves")).to_have_text("1")
        p.locator("#back").click()
        p.locator("#shop").click()
        expect(p.locator(".look img")).to_have_count(6)
        p.evaluate("Promise.all(Array.from(document.images).map(img=>img.decode()))")
        p.locator("#close").click()
        p.locator("[data-game=mobilizitsiia] .play").click()
        p.keyboard.press("ArrowRight")
        p.keyboard.press("p")
        expect(p.locator("#readout")).to_have_text("Пауза")
        p.locator("#back").click()
        p.locator("[data-game=airmail] .play").click()
        p.locator("#airStart").click()
        p.keyboard.press("p")
        expect(p.locator("#airStart")).to_have_text("Продовжити")
        context.close()
        assert not errors,errors
        assert not blocked,blocked
        print(browser.browser_type.name,size,"3 games, 6 skins, no web requests")

if __name__=="__main__":
    path=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"dist/andrii-v24-offline.html"
    with sync_playwright() as pw:
        b=browser_start(pw)
        try: check(b,path)
        finally: b.close()
