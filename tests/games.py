"""Interaction, restoration and keyboard/touch coverage in a disposable browser."""
import json
import unittest
from playwright.sync_api import expect
from browser import CHASE, AIR, BEACONS, back, close, login, once, play, wallet
from local_site import Sandbox, browser_start, saved, sync_playwright, OWNER, HOME, OTHER

LIGHTS = "lm.beacons.v1.guest"


def hints(page):
    # Each hint turns a real button. Never write an answer into the app state.
    for _ in range(36):
        if page.locator("#nextLight").is_visible():
            break
        page.keyboard.press("h")
    expect(page.locator("#nextLight")).to_be_visible()


def solve(page):
    turns=page.evaluate("""()=>{
        const b=Beacons.create(5,+dayKey())
        return b.grid.map((mask,i)=>Beacons.turns(mask,b.solution[i]))
    }""")
    for i,n in enumerate(turns):
        for _ in range(n):
            if page.locator("#nextLight").is_visible():return
            page.locator('[data-tile="'+str(i)+'"]').press("Space")
    expect(page.locator("#nextLight")).to_be_visible()


class GameTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        cls.browser=browser_start(cls.pw)
        print("Browser",cls.browser.browser_type.name,cls.browser.version)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def site(self,**options):
        return Sandbox(self.browser,**options)

    def phone(self,**options):
        return self.site(width=390,height=844,touch=True,**options)

    def test_first_visit_favorites_and_search(self):
        with self.phone(intro=True,reduced=False) as s:
            p=s.open()
            expect(p.locator("#introLM")).to_be_visible()
            p.locator("#introLM button").tap()
            expect(p.locator("#introLM")).to_be_hidden()
            expect(p.locator("[data-game]")).to_have_count(3)
            p.locator("#fav").tap()
            expect(p.locator(".empty")).to_be_visible()
            p.locator(".empty button").tap()
            p.locator(BEACONS+" .like").tap()
            p.locator("#fav").tap()
            expect(p.locator(BEACONS+" .like")).to_have_attribute("aria-pressed","true")
            p.reload()
            expect(p.locator("#introLM")).to_be_hidden()
            p.locator("#fav").tap()
            expect(p.locator("[data-game]")).to_have_count(1)
            p.locator("#toggleSearch").tap()
            q=p.locator("#query")
            expect(q).to_be_focused()
            q.fill("абвгд")
            expect(p.locator(".empty")).to_be_visible()
            p.locator("#clear").tap()
            q.fill(" СВІТЛО  МАЯ’КИ ")
            expect(p.locator("[data-game]")).to_have_count(1)
            q.press("Enter")
            expect(p.locator("#lights")).to_be_visible()
            back(p)
            p.keyboard.press("Escape")
            expect(q).to_be_hidden()
            p.locator(BEACONS+" .like").tap()
            expect(p.locator(".empty button")).to_be_focused()
            p.locator("#all").tap()
            expect(p.locator("[data-game]")).to_have_count(3)
            self.assertFalse(s.calls)

    def test_keyboard_history_and_reset(self):
        with self.site() as s:
            p=s.open()
            p.keyboard.press("/")
            expect(p.locator("#query")).to_be_focused()
            p.keyboard.type("beacons")
            p.keyboard.press("Enter")
            cell=p.locator("#tiles .tile:focus")
            expect(cell).to_have_count(1)
            before=int(cell.get_attribute("data-tile"))
            p.keyboard.press("ArrowRight" if before%5<4 else "ArrowLeft")
            self.assertEqual(abs(int(cell.get_attribute("data-tile"))-before),1)
            p.keyboard.press("h")
            expect(p.locator("#moves")).to_have_text("1")
            p.keyboard.press("z")
            expect(p.locator("#moves")).to_have_text("0")
            expect(p.locator("#hints")).to_have_text("1")
            p.keyboard.press("Space")
            expect(p.locator("#moves")).to_have_text("1")
            p.keyboard.press("Escape")
            expect(p.locator("#resumeLights")).to_be_visible()
            p.locator("#resumeLights").click()
            p.locator("#restart").click()
            expect(p.locator("#keepLight")).to_be_focused()
            p.locator("#keepLight").click()
            expect(p.locator("#moves")).to_have_text("1")
            p.locator("#restart").click()
            p.locator("#resetLight").click()
            expect(p.locator("#moves")).to_have_text("0")
            expect(p.locator("#hints")).to_have_text("0")
            p.keyboard.press("h")
            p.go_back()
            expect(p.locator("#player")).to_be_hidden()
            expect(p.locator(BEACONS+" .play")).to_be_focused()
            p.go_forward()
            expect(p.locator("#moves")).to_have_text("1")
            p.reload()
            expect(p).to_have_url(HOME)
            play(p)
            expect(p.locator("#moves")).to_have_text("1")
            back(p)
            expect(p.locator("#mount > *")).to_have_count(0)

    def test_touch_training_sizes_and_resume(self):
        with self.phone(extra=once({"dnipro.wallet.1":59,"dnipro.wallet.2":120})) as s:
            p=s.open()
            play(p)
            source=p.locator(".tile.beacon")
            expect(source).to_be_disabled()
            b=source.bounding_box()
            # A physical finger can still touch the immovable center tile.
            p.touchscreen.tap(b["x"]+b["width"]/2,b["y"]+b["height"]/2)
            expect(p.locator("#moves")).to_have_text("0")
            cell=p.locator(".tile:not([aria-disabled])").first
            start=cell.bounding_box()
            cell.tap()
            expect(p.locator("#moves")).to_have_text("1")
            self.assertAlmostEqual(start["y"],cell.bounding_box()["y"],delta=1)
            p.locator("#hint").tap()
            expect(p.locator("#moves")).to_have_text("2")
            daily=p.evaluate("Lights.read().daily")
            for n in (4,5,6):
                p.locator(f'[data-size="{n}"]').tap()
                expect(p.locator(".tile")).to_have_count(n*n)
                cell.tap()
                expect(p.locator("#moves")).to_have_text("1")
            back(p)
            expect(p.locator(BEACONS+" .play")).to_contain_text("Продовжити")
            p.reload()
            play(p)
            expect(p.locator(".tile")).to_have_count(36)
            expect(p.locator("#moves")).to_have_text("1")
            p.locator("#shuffleBoard").tap()
            p.locator("#keepLight").tap()
            expect(p.locator("#moves")).to_have_text("1")
            p.locator("#shuffleBoard").tap()
            p.locator("#resetLight").tap()
            expect(p.locator("#moves")).to_have_text("0")
            p.locator('[data-size="4"]').tap()
            expect(p.locator("#moves")).to_have_text("1")
            hints(p)
            expect(p.locator(".winStats b").last).to_have_text("1")
            p.locator("#nextLight").tap()
            expect(p.locator("#moves")).to_have_text("0")
            p.locator('[data-size="0"]').tap()
            self.assertEqual(p.evaluate("Lights.read().daily"),daily)
            self.assertEqual(wallet(p),[59,120,0])
            self.assertFalse(s.calls)

    def test_kyiv_midnight_daily_win_and_privacy(self):
        with self.site(extra="""Object.defineProperty(navigator,'clipboard',{value:{
            writeText:async t=>window.fixtureResult=t}})""") as s:
            p=s.p
            p.clock.set_fixed_time("2026-12-27T21:59:00Z")
            s.open()
            day=p.evaluate("dayKey()")
            self.assertEqual(day,"20261227")
            play(p)
            solve(p)
            self.assertEqual(p.evaluate("Lights.summary().streak"),1)
            self.assertGreater(p.evaluate("Lights.summary().best"),0)
            expect(p.locator("#hints")).to_have_text("0")
            p.locator("#copyResult").click()
            result=p.evaluate("window.fixtureResult")
            self.assertRegex(result,r"^Маяки · Поле дня · 27\.12\.2026 · \d+ ходів · підказок 0$")
            close(p)
            p.clock.set_fixed_time("2026-12-27T22:00:01Z")
            p.evaluate("checkDay()")
            expect(p.locator("#todayBoard")).to_be_visible()
            p.locator("#todayBoard").click()
            expect(p.locator("#lightMode")).to_contain_text("28.12.2026")
            expect(p.locator("#moves")).to_have_text("0")
            self.assertEqual(p.evaluate("Lights.summary().streak"),1)
            hints(p)
            self.assertEqual(p.evaluate("Lights.summary().streak"),2)
            self.assertEqual(p.evaluate("Lights.read().won"),["20261227","20261228"])
            close(p)
            back(p)
            expect(p.locator(BEACONS+" .play")).to_contain_text("Результат дня")
            play(p)
            expect(p.locator("#nextLight")).to_be_visible()
            self.assertEqual(p.evaluate("Lights.summary().streak"),2)
            p.clock.set_fixed_time("2026-12-30T16:00:00Z")
            self.assertEqual(p.evaluate("Lights.summary().streak"),0)
            self.assertEqual(wallet(p),[0,0,0])

    def test_damaged_or_unavailable_device_storage(self):
        extra=once({LIGHTS:json.dumps({"daily":{"seed":99999999},"last":99,"won":[123,"bad"]})})
        with self.phone(extra=extra) as s:
            p=s.open()
            play(p)
            p.locator("#hint").tap()
            self.assertEqual(p.evaluate("Lights.summary().day.moves"),1)
            self.assertEqual(p.evaluate("Lights.read().won"),[])
            p.evaluate("""()=>{
              const write=Storage.prototype.setItem
              Storage.prototype.setItem=function(k,v){
                if(k.startsWith('lm.beacons')||k.startsWith('gameon.'))throw new Error('disabled in fixture')
                return write.call(this,k,v)
              }
            }""")
            p.locator("#hint").tap()
            expect(p.locator("#storageWarning")).to_be_visible()
            back(p)
            p.locator("#sound").tap()
            expect(p.locator("#localNote")).to_be_visible()
            play(p)
            expect(p.locator("#moves")).to_have_text("2")
            expect(p.locator("#storageWarning")).to_be_visible()

    def test_classic_chase_audio_pause_controls(self):
        with self.site(reduced=False) as s:
            p=s.open()
            self.assertFalse([a for a in s.assets if a.endswith(".wav")])
            play(p,CHASE)
            p.keyboard.press("1")
            expect(p.locator("#readout")).to_contain_text("Рівень 1")
            self.assertEqual(p.evaluate("get('dnipro.level')"),"1")
            self.assertFalse([a for a in s.assets if a.endswith(".wav")])
            with p.expect_request("**/voice-0.wav"):
                p.keyboard.press("ArrowRight")
            p.locator("#menu").click()
            expect(p.locator("#resumeGame")).to_contain_text("Продовжити")
            expect(p.locator("#readout")).to_have_text("Пауза")
            p.locator("#gameHelp").click()
            p.locator("#fromHelp").click()
            self.assertTrue(p.evaluate("frame.active()"))
            p.keyboard.press("p")
            expect(p.locator("#readout")).to_have_text("Пауза")
            p.locator("#wallet").click()
            expect(p.locator(".wardrobe")).to_be_visible()
            close(p)
            expect(p.locator("#readout")).to_have_text("Пауза")
            p.keyboard.press("p")
            self.assertTrue(p.evaluate("frame.active()"))
            p.evaluate("window.dispatchEvent(new Event('blur'))")
            expect(p.locator("#readout")).to_have_text("Пауза")
            p.keyboard.press("m")
            expect(p.locator("#loud")).to_have_value("0")
            back(p)
            n=len([a for a in s.assets if a.endswith(".wav")])
            play(p,CHASE)
            p.keyboard.press("ArrowDown")
            p.keyboard.press("p")
            self.assertEqual(len([a for a in s.assets if a.endswith(".wav")]),n)
            back(p)
            expect(p.locator("#mount > *")).to_have_count(0)

    def test_classic_flight_and_hangar(self):
        with self.phone(extra=once({"night.best":25,"gameon.sound":0})) as s:
            p=s.open()
            play(p,AIR)
            expect(p.locator(".hangar button:enabled")).to_have_count(3)
            p.locator(".hangar button").last.tap()
            expect(p.locator(".hangar button").last).to_have_attribute("aria-pressed","true")
            p.locator("#airStart").tap()
            p.keyboard.press("Space")
            p.keyboard.press("p")
            expect(p.locator("#airStart")).to_have_text("Продовжити")
            p.locator("#airStart").tap()
            p.locator("#menu").tap()
            expect(p.locator("#resumeGame")).to_contain_text("Продовжити")
            p.locator("#resumeGame").tap()
            self.assertTrue(p.evaluate("frame.active()"))
            p.evaluate("window.dispatchEvent(new Event('blur'))")
            expect(p.locator("#airStart")).to_have_text("Продовжити")
            p.locator(".airHome").tap()
            expect(p.locator("#airStart")).to_have_text("Злетіти")
            back(p)
            play(p,AIR)
            expect(p.locator(".hangar button").last).to_have_attribute("aria-pressed","true")
            self.assertFalse([a for a in s.assets if a.endswith(".wav")])
            back(p)
            self.assertEqual(p.evaluate("points(games[1],2)"),25)

    def test_tools_guest_lock_and_authenticated_input(self):
        with self.site() as s:
            p=s.open()
            p.locator("#toolsNav").click()
            expect(p.locator("#up-play")).to_be_disabled()
            p.locator("#openRoulette").click()
            expect(p.locator("#rl-play")).to_be_disabled()
            self.assertEqual(s.calls,[])
            p.locator("#all").click()
            s.progress=saved(p.evaluate("dayKey()"))
            s.login()
            p.locator("#toolsNav").click()
            expect(p.locator("#up-play")).to_be_enabled()
            currency=p.locator('[data-currency="2"]')
            currency.focus()
            p.evaluate("reflect()")
            expect(currency).to_be_focused()
            currency.press("Enter")
            expect(currency).to_have_attribute("aria-pressed","true")
            p.locator("#up-chanceField").fill("12")
            p.evaluate("reflect()")
            expect(p.locator("#up-chanceField")).to_have_value("12")
            p.locator("#up-chanceField").press("Enter")
            expect(p.locator("#up-wheelChance")).to_have_text("12%")
            p.locator("#openRoulette").click()
            expect(p.locator("#rl-play")).to_be_enabled()
            token=p.locator('[data-rl-currency="1"]')
            token.focus()
            p.evaluate("reflect()")
            expect(token).to_be_focused()
            p.locator("#rl-amount").fill("32")
            p.evaluate("reflect()")
            expect(p.locator("#rl-amount")).to_have_value("32")
            self.assertEqual(wallet(p),[81,146,52])
            self.assertFalse([a for a in s.calls if a[1].endswith(("lm_upgrade","lm_roulette"))])

    def test_tools_legacy_pending_is_scoped(self):
        pending={"currency":2,"stake":2,"request":OTHER}
        context={"lm.upgrade.pending."+OWNER:json.dumps(dict(pending,units=25000)),
                 "lm.roulette.pending."+OWNER:json.dumps(dict(pending,owner=OWNER,choice="red"))}
        with self.phone(extra=once(context)) as s:
            p=login(s)
            p.locator("#toolsNav").tap()
            expect(p.locator("#up-play")).to_contain_text("ПЕРЕВІРИТИ РЕЗУЛЬТАТ")
            expect(p.locator("#up-stakeField")).to_be_disabled()
            p.locator("#openRoulette").tap()
            expect(p.locator("#rl-play")).to_contain_text("ПЕРЕВІРИТИ РЕЗУЛЬТАТ")
            expect(p.locator("#rl-amount")).to_be_disabled()
            self.assertEqual(wallet(p),[81,146,52])
            self.assertFalse([a for a in s.calls if a[1].endswith(("lm_upgrade","lm_roulette"))])

if __name__=="__main__":
    unittest.main()
