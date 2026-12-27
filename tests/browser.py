"""Offline Playwright integration checks. Run this file from the checkout root."""
import copy
import re
import json
import unittest
from playwright.sync_api import expect
from local_site import (Sandbox, browser_start, saved, storage, sync_playwright,
                        OWNER, DEVICE, OTHER, NICK, PASS, HOME)

BEACONS = '[data-game="beacons"]'
CHASE = '[data-game="mobilizitsiia"]'
AIR = '[data-game="airmail"]'
SAVE = "/rest/v1/gameon_saves"


def once(data):
    return ("if(!sessionStorage.fixtureReady){sessionStorage.fixtureReady='1';"+
            storage(data)+"}")


def wallet(page):
    return page.evaluate("[1,2,3].map(balance)")


def play(page,game=BEACONS):
    page.locator(game+" .play").click()
    expect(page.locator("#player")).to_be_visible()


def back(page):
    page.locator("#back").click()
    expect(page.locator("#player")).to_be_hidden()
    expect(page).to_have_url(HOME)


def close(page):
    page.locator("#close").click()
    expect(page.locator("#pop")).to_be_hidden()


def login(s):
    p=s.open()
    s.progress=saved(p.evaluate("dayKey()"))
    s.login()
    return p


class BrowserTests(unittest.TestCase):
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

    def test_mobile_sign_in_v23_and_sign_out(self):
        guest={"dnipro.wallet.2":321,"dnipro.best.1":56,"dnipro.skin.lead.bee":1,
               "gameon.likes":json.dumps(["airmail"]),"go.device":DEVICE}
        with self.phone(extra=once(guest)) as s:
            p=s.open()
            self.assertEqual(wallet(p),[0,321,0])
            play(p)
            p.locator("#hint").tap()
            back(p)
            s.progress=saved(p.evaluate("dayKey()"))
            s.login()
            expect(p.locator("#account span")).to_have_text(NICK)
            self.assertEqual(wallet(p),[81,146,52])
            self.assertEqual(p.evaluate("cloud.records"),{"1":56,"2":54,"3":17})
            self.assertEqual(s.progress["records"]["1"],56)
            self.assertEqual(p.evaluate("cloud.owned"),{"team":True,"pink":True})
            self.assertEqual(p.evaluate("points(games[1],2)"),31)
            self.assertEqual(p.evaluate("dayProgress()"),[3,5])
            self.assertEqual(p.evaluate("Lights.key()"),"lm.beacons.v1."+OWNER)
            self.assertFalse(p.evaluate("!!Lights.summary().day?.moves"))
            p.locator("#fav").tap()
            expect(p.locator("[data-game]")).to_have_count(1)
            expect(p.locator(AIR)).to_be_visible()
            p.locator("#account").tap()
            expect(p.locator("#userLine")).to_have_text(NICK)
            expect(p.locator("#syncState")).to_contain_text("Синхронізовано")
            with p.expect_navigation(wait_until="domcontentloaded"):
                p.locator("#stayLocal").tap()
            expect(p.locator("#account:enabled span")).to_have_text("Увійти")
            self.assertEqual(wallet(p),[0,321,0])
            self.assertEqual(p.evaluate("Lights.summary().day.moves"),1)
            self.assertIn(("POST","/auth/v1/token"),s.calls)
            self.assertIn(("POST","/auth/v1/logout"),s.calls)

    def test_desktop_existing_cache_and_remote_conflict(self):
        # A known user has an existing v23 cache. Guest records must not be imported again.
        prior={"records":{"2":61},"flight":39}
        with self.site(extra=once({"go.save."+OWNER:json.dumps(prior),"night.best":600})) as s:
            p=s.open()
            s.progress=saved(p.evaluate("dayKey()"))
            s.progress["extension"]={"keep":True}
            s.progress["records"]["extra"]=65
            s.progress["owned"]["legacy"]=True
            s.progress["upg"]["extra"]=[5]
            s.conflicts=1
            s.login()
            self.assertEqual(s.calls.count(("PATCH",SAVE)),2)
            self.assertEqual(s.progress["records"]["2"],81)
            self.assertEqual(s.progress["records"]["extra"],65)
            self.assertEqual(s.progress["owned"]["legacy"],True)
            self.assertEqual(s.progress["upg"]["extra"],[5])
            self.assertEqual(s.progress["extension"],{"keep":True})
            self.assertEqual(s.progress["flight"],39)
            self.assertEqual(p.evaluate("cloud.flight"),39)
            self.assertEqual(wallet(p),[81,146,52])
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertEqual(s.calls.count(("PATCH",SAVE)),2)
            expect(p.locator(CHASE+" .record b")).to_have_text("81")
            expect(p.locator(AIR+" .record b")).to_have_text("39")

    def test_registration_validation_and_new_save(self):
        with self.site() as s:
            p=s.open()
            p.locator("#account").click()
            p.locator("#createTab").click()
            for nick,first,second,error in (("!!",PASS,PASS,"Введи від"),
                    (NICK,"123","123","12 символів"),(NICK,PASS,"x","не збігаються")):
                p.locator("#nickname").fill(nick)
                p.locator("#passLM").fill(first)
                p.locator("#repeatLM").fill(second)
                p.locator("#submitLM").click()
                expect(p.locator("#formNote.bad")).to_contain_text(error)
            self.assertFalse(s.calls)
            p.locator("#repeatLM").fill(PASS)
            s.submit_login()
            self.assertIn(("POST","/auth/v1/signup"),s.calls)
            self.assertIn(("POST",SAVE),s.calls)
            self.assertEqual(wallet(p),[0,0,0])
            self.assertEqual(s.progress["flight"],0)
            self.assertEqual(s.progress["daily"]["scores"],[0,0])

    def test_invalid_login_recovery_and_old_profile(self):
        with self.phone() as s:
            p=s.open()
            s.bad_login=True
            s.fill_login()
            p.locator("#seePwd").click()
            expect(p.locator("#passLM")).to_have_attribute("type","text")
            p.locator("#seePwd").click()
            expect(p.locator("#passLM")).to_have_attribute("type","password")
            p.locator("#submitLM").tap()
            expect(p.locator("#formNote.bad")).to_contain_text("Неправильний")
            self.assertNotIn(("GET",SAVE),s.calls)
            p.locator("#oldLM").tap()
            expect(p.locator("#legacyEmail")).to_be_visible()
            p.locator("#stayLocal").tap()
            close(p)
            s.bad_login=False
            s.legacy=True
            s.progress=saved(p.evaluate("dayKey()"))
            s.login()
            p.locator("#account").tap()
            expect(p.locator("#migrate")).to_be_visible()
            expect(p.locator("#userLine")).to_have_text("Старий профіль")
            p.locator("#migrate").tap()
            expect(p.locator("#repeatLM")).to_be_visible()
            p.locator("#stayLocal").tap()
            self.assertEqual(wallet(p),[81,146,52])
            self.assertNotIn(("POST",SAVE),s.calls)

    def test_offline_recovery_and_invalid_snapshot(self):
        with self.site() as s:
            p=login(s)
            original=copy.deepcopy(s.progress)
            s.offline=True
            p.evaluate("put('dnipro.best',71)")
            self.assertFalse(p.evaluate("syncNow()"))
            expect(p.locator("#account")).to_have_class(re.compile("syncWarning"))
            self.assertEqual(wallet(p),[81,146,52])
            self.assertEqual(s.progress,original)
            self.assertEqual(p.evaluate("JSON.parse(localStorage.getItem('go.save.'+userId)).records[2]"),71)
            s.offline=False
            for bad in [[],None,{"devices":[]},{"upg":{"seq":11,"delta":[5]}}]:
                s.progress=bad
                # A missing row (None) in the mock would be an insert. Use a bad revision instead.
                if bad is None:
                    s.revision="invalid"
                    s.progress=copy.deepcopy(original)
                self.assertFalse(p.evaluate("syncNow()"))
                self.assertEqual(wallet(p),[81,146,52])
                s.revision=11
            self.assertFalse(any(m in ("PATCH","POST") and path==SAVE for m,path in s.calls))
            s.progress=original
            s.progress["upg"]={"seq":11,"delta":[2,1,1]}
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertEqual(wallet(p),[87,133,58])
            self.assertEqual(s.progress["records"]["2"],71)
            self.assertEqual(s.calls.count(("PATCH",SAVE)),1)
            self.assertTrue(p.evaluate("!busy&&!queued"))

    def test_skin_confirm_cancel_refresh_and_rejection(self):
        with self.phone() as s:
            p=login(s)
            p.locator("#pocket").tap()
            suit=p.locator('[data-wear="2"]')
            suit.tap()
            expect(p.locator("#details")).to_contain_text("146 → 96")
            p.locator("#cancelSkin").tap()
            self.assertEqual(wallet(p),[81,146,52])
            suit.tap()
            s.progress["upg"]={"seq":8,"delta":[-4,15,-5]}
            self.assertTrue(p.evaluate("syncNow()"))
            expect(p.locator("#buySkin")).to_have_count(0)
            expect(p.locator("#storeInfo")).to_contain_text("Оновлено баланс")
            self.assertEqual(wallet(p),[81,147,52])
            suit.tap()
            p.locator("#buySkin").tap()
            self.assertEqual(wallet(p),[81,97,52])
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertTrue(s.progress["owned"]["sport"])
            self.assertEqual(p.evaluate("equipped('lead').id"),"sport")
            p.locator('[data-wear="0"]').tap()
            suit.tap()
            self.assertEqual(wallet(p),[81,97,52])
            p.locator('[data-wear="3"]').tap()
            p.locator("#buySkin").tap()
            s.reject_purchase=True
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertEqual(wallet(p),[81,97,52])
            self.assertNotIn("orange",s.progress["owned"])
            expect(p.locator("#storeInfo")).to_contain_text("відхилив")
            self.assertEqual(p.evaluate("equipped('lead').id"),"standard")
            close(p)
            p.reload()
            expect(p.locator("#account.online:enabled")).to_be_visible()
            self.assertEqual(wallet(p),[81,97,52])

    def test_rewards_and_double_credit_prevention(self):
        with self.site() as s:
            p=s.open()
            self.assertEqual(p.evaluate("Array.from({length:31},(_,i)=>i).filter(i=>rewardDue(i,ECONOMY.chaseEvery))"),[10,20,30])
            self.assertEqual(p.evaluate("ECONOMY.flightEvery.map(n=>rewardCount(500,n))"),[25,5,2])
            self.assertEqual(p.evaluate("catalog.map(i=>[i.id,i.currency||0,i.cost||0])"),
                [["standard",0,0],["team",2,100],["sport",2,50],["orange",1,50],["bee",3,25],["pink",0,0]])
            self.assertEqual(p.evaluate("[0,1].map(i=>[4,5,5,6,2].map(v=>dailyScore(i,v)))"),
                [[False,True,False,False,False]]*2)
            self.assertEqual(wallet(p),[0,10,0])
            p.reload()
            self.assertFalse(p.evaluate("dailyScore(1,7)"))
            self.assertEqual(wallet(p),[0,10,0])
            s.progress=saved(p.evaluate("dayKey()"))
            s.login()
            self.assertEqual(p.evaluate("[dailyScore(0,5),dailyScore(0,6),dailyScore(1,6)]"),[True,False,False])
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertEqual(wallet(p),[81,151,52])
            self.assertEqual(s.progress["daily"]["scores"],[6,6])
            self.assertEqual(len(s.progress["devices"]),3)
            self.assertTrue(p.evaluate("syncNow()"))
            self.assertEqual(wallet(p),[81,151,52])

    def test_two_tabs_share_favorites_and_preserve_solved_board(self):
        from games import hints
        with self.site(extra=once({"dnipro.wallet.2":75})) as s:
            p=s.open()
            q=s.ctx.new_page()
            q.on("pageerror",lambda err:s.errors.append(str(err)[:100]))
            q.add_init_script("sessionStorage.setItem('lm.notice.v2','1')")
            q.goto(HOME)
            expect(q.locator("#account")).to_be_enabled()
            q.locator(BEACONS+" .like").click()
            expect(p.locator(BEACONS+" .like")).to_have_attribute("aria-pressed","true")
            p.locator("#shop").click()
            p.locator('[data-wear="2"]').click()
            expect(p.locator("#buySkin")).to_be_visible()
            q.evaluate("put('dnipro.wallet.2',20)")
            expect(p.locator("#buySkin")).to_have_count(0)
            expect(p.locator('[data-wear="2"]')).to_be_disabled()
            self.assertEqual(wallet(p),[0,20,0])
            close(p)
            play(p)
            play(q)
            q.keyboard.press("h")
            hints(p)
            completed=p.evaluate("Lights.read().daily")
            q.keyboard.press("h")
            self.assertEqual(q.evaluate("Lights.read().daily"),completed)
            self.assertEqual(q.evaluate("Lights.summary().streak"),1)
            self.assertEqual(wallet(q),[0,20,0])
            self.assertFalse(s.calls)

    def test_dropped_request_can_only_recheck_existing_receipt(self):
        pending={"currency":2,"stake":2,"request":OTHER,"owner":OWNER}
        upgrade="lm.upgrade.pending."+OWNER
        roulette="lm.roulette.pending."+OWNER
        context={upgrade:json.dumps(dict(pending,units=25000)),
                 roulette:json.dumps(dict(pending,choice="red"))}
        with self.site(extra=once(context)) as s:
            p=login(s)
            old=dict(win=False,angle=2.4,payout=0)
            spin=dict(win=False,number=2,color="black",payout=0)
            s.receipts={
                "/rest/v1/rpc/lm_upgrade":[dict(old,upg={}),dict(old,upg={"seq":8,"delta":[-4,12,-5]})],
                "/rest/v1/rpc/lm_roulette":[dict(spin,upg={}),dict(spin,upg={"seq":9,"delta":[-4,10,-5]})]
            }
            p.locator("#toolsNav").click()
            for stem,key,original in [("up",upgrade,146),("rl",roulette,144)]:
                if stem=="rl":p.locator("#openRoulette").click()
                action=p.locator("#"+stem+"-play")
                expect(action).to_have_text("ПЕРЕВІРИТИ РЕЗУЛЬТАТ")
                action.click()
                expect(p.locator("#"+stem+"-status")).to_contain_text("втрачено")
                self.assertEqual(wallet(p),[81,original,52])
                self.assertEqual(p.evaluate("k=>JSON.parse(localStorage.getItem(k)).request",key),OTHER)
                expect(action).to_have_text("ПЕРЕВІРИТИ РЕЗУЛЬТАТ")
                action.click()
                expect(action).to_have_text("UPGRADE" if stem=="up" else "КРУТИТИ")
                self.assertIsNone(p.evaluate("k=>localStorage.getItem(k)",key))
                self.assertEqual(wallet(p),[81,original-2,52])
            self.assertEqual(s.checked_requests,[OTHER]*4)
            self.assertEqual(p.evaluate("cloud.upg.seq"),9)
            self.assertEqual(p.evaluate("JSON.parse(localStorage.getItem('go.save.'+userId)).upg.seq"),9)

    def test_guest_after_sdk_is_unavailable(self):
        with self.site() as s:
            s.no_sdk=True
            p=s.open()
            self.assertTrue(p.evaluate("!window.supabase&&!client"))
            p.locator("#account").click()
            expect(p.locator("#retryAuth")).to_be_visible()
            p.locator("#stayLocal").click()
            play(p)
            p.locator("#hint").click()
            expect(p.locator("#moves")).to_have_text("1")
            self.assertEqual(s.calls,[])


if __name__=="__main__":
    unittest.main()
