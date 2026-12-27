"""Serve the local checkout entirely from Playwright routing. There is no web server.
The real, vendored JS SDK receives simulated HTTP responses in an ephemeral context.
Never run these checks with a personal browser profile or against production services.
"""
from pathlib import Path
from urllib.parse import urlparse, parse_qs
import mimetypes
import os
import json
import time
import copy
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://arcade.invalid"
HOME = ORIGIN + "/andrii/"
OWNER = "11111111-1111-4111-8111-111111111111"
DEVICE = "22222222-2222-4222-8222-222222222222"
OTHER = "33333333-3333-4333-8333-333333333333"
NICK = "Тест_Маяк25"
PASS = "browser-fixture-only-24"
ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789_-абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
ADDRESS = "lm" + "".join(f"{ALPHABET.index(c):02d}" for c in NICK.lower()) + "@players.levamclovin.github.io"

def saved(day):
    return {
        "devices": {DEVICE:[72,221,35],OTHER:[13,11,22]},
        "records": {"1":23,"2":54,"3":17},
        "owned": {"team":True,"pink":True},
        "flight":31, "daily":{"key":day,"scores":[3,5]},
        "upg":{"seq":7,"delta":[-4,14,-5]}
    }

def storage(data):
    """Generate a bootstrap script using only synthetic guest preferences."""
    return "for(const [k,v] of Object.entries("+json.dumps(data)+"))localStorage.setItem(k,String(v));"


class Sandbox:
    def __init__(self, browser, width=1366, height=900, touch=False, reduced=True, intro=False, extra="", root=ROOT):
        self.ctx=browser.new_context(viewport={"width":width,"height":height},
            is_mobile=touch and browser.browser_type.name!="firefox",has_touch=touch,device_scale_factor=1,
            timezone_id="Europe/Kyiv",locale="uk-UA",service_workers="block",
            reduced_motion="reduce" if reduced else "no-preference")
        self.ctx.route("**/*",self.handle)
        if hasattr(self.ctx,"route_web_socket"):
            self.ctx.route_web_socket("**/*",lambda ws:ws.close())
        self.assets=[]
        self.calls=[]
        self.errors=[]
        self.conflicts=0
        self.revision=11
        self.progress=None
        self.offline=False
        self.legacy=False
        self.reject_purchase=False
        self.bad_login=False
        self.no_sdk=False
        self.server_fail=False
        self.receipts={}
        self.checked_requests=[]
        self.root=Path(root)
        self.p=self.ctx.new_page()
        self.p.set_default_timeout(5000)
        self.p.on("pageerror",lambda e:self.errors.append(str(e)[:120]))
        self.p.on("console",self.console)
        if not intro:
            self.p.add_init_script("try{sessionStorage.setItem('lm.notice.v2','1')}catch{}")
        if extra:self.p.add_init_script(extra)

    def __enter__(self):return self
    def __exit__(self,kind,*_):
        self.ctx.close()
        if not kind:assert not self.errors,self.errors

    def console(self,m):
        # Never inspect headers or log credentials, URLs, or response bodies.
        # Firefox reports an intentionally aborted request as a CORS error.
        if self.no_sdk and "supabase-2.57.4.js" in m.text:return
        if self.offline and 'Cross-Origin Request Blocked' in m.text:return
        if m.type=="error" and not m.text.startswith("Failed to load resource"):
            self.errors.append(m.text.split("https:")[0][:150])

    def open(self):
        self.p.goto(HOME)
        self.p.locator("#account:enabled").wait_for(state="attached")
        self.p.locator("[data-game]").first.wait_for(state="attached")
        return self.p

    def shot(self,path,full=False):
        self.p.evaluate("document.fonts.ready")
        self.p.wait_for_timeout(110)
        self.p.screenshot(path=str(path),full_page=full,animations="disabled")

    def handle(self,route):
        url=urlparse(route.request.url)
        if url.hostname=="arcade.invalid" and url.path.startswith("/andrii/"):
            path=url.path[len("/andrii/"):] or "index.html"
            self.assets.append(path)
            dest=(self.root/path).resolve()
            if dest.is_file() and dest.is_relative_to(self.root.resolve()) and (
                    path=="index.html" or path.startswith(("app/","assets/","styles/"))):
                if self.no_sdk and "/supabase-" in path:return route.abort()
                mime=mimetypes.guess_type(path)[0] or "application/octet-stream"
                if mime.startswith("text/"):mime+="; charset=utf-8"
                return route.fulfill(path=dest,content_type=mime)
        if url.hostname and url.hostname.endswith(".supabase.co"):
            return self.simulate(route,url)
        self.errors.append("Unexpected network request "+route.request.resource_type)
        return route.abort()

    def simulate(self,route,url):
        headers={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"*",
                 "Access-Control-Allow-Methods":"GET,POST,PATCH,OPTIONS",
                 "Access-Control-Expose-Headers":"Content-Range"}
        def reply(obj=None,status=200):
            if status==204:return route.fulfill(status=204,headers=headers)
            return route.fulfill(status=status,headers=headers,content_type="application/json",body=json.dumps(obj))
        method=route.request.method
        if method=="OPTIONS":return reply(status=204)
        path=url.path
        self.calls.append((method,path))
        if self.offline:return route.abort("internetdisconnected")
        if self.server_fail:return reply({"message":"Simulated interruption"},503)
        q=parse_qs(url.query)
        if path in ("/auth/v1/token","/auth/v1/signup"):
            data=route.request.post_data_json
            if self.bad_login or data.get("email")!=ADDRESS or data.get("password")!=PASS:
                return reply({"error":"invalid_grant","message":"Invalid login credentials"},400)
            address="sample@example.invalid" if self.legacy else ADDRESS
            return reply({"access_token":"browser-test-placeholder","refresh_token":"browser-test-placeholder",
                "expires_in":3600,"expires_at":int(time.time())+3600,"token_type":"bearer",
                "user":{"id":OWNER,"email":address,"aud":"authenticated","role":"authenticated",
                        "app_metadata":{"provider":"email"},"user_metadata":{"nickname":NICK}}})
        if path=="/auth/v1/logout":return reply(status=204)
        if path=="/auth/v1/otp":return reply({})
        if path=="/rest/v1/gameon_saves":
            if method in ("GET","PATCH") and q.get("owner")!=["eq."+OWNER]:
                self.errors.append("Missing synthetic owner restriction")
                return reply([],403)
            if method=="GET":
                return reply([] if self.progress is None else [{"revision":self.revision,"progress":self.progress}])
            if method=="PATCH":
                body=route.request.post_data_json
                if self.conflicts:
                    self.conflicts-=1
                    self.revision+=1
                    self.progress["records"]["2"]=81
                    return reply([])
                if self.reject_purchase:
                    self.reject_purchase=False
                    return reply({"code":"P0001","message":"fixture rejection"},400)
                if q.get("revision")!=["eq."+str(self.revision)]:return reply([])
                self.revision+=1
                if self.revision!=body["revision"]:self.errors.append("Wrong revision counter")
                self.progress=copy.deepcopy(body["progress"])
                return reply([{"revision":self.revision}])
            if method=="POST":
                if self.progress is not None:return reply({"code":"23505"},409)
                self.progress=route.request.post_data_json["progress"]
                self.revision=1
                return reply([{"revision":self.revision}])
        if method=="POST" and path in self.receipts:
            # Only explicitly scripted replays of a synthetic, previously pending request.
            data=route.request.post_data_json
            if data.get("p_request")!=OTHER:
                self.errors.append("Unexpected or new request")
                return reply({},403)
            self.checked_requests.append(data["p_request"])
            receipt=self.receipts[path].pop(0)
            if receipt["upg"].get("seq"):
                self.progress["upg"]=copy.deepcopy(receipt["upg"])
            return reply(receipt)
        if path=="/rest/v1/rpc/lm_roulette_stats":
            return reply({"won":[1,2,3],"lost":[2,3,4]})
        self.errors.append("Unexpected API request "+method+" "+path)
        return reply({"message":"Request blocked"},403)

    def fill_login(self):
        self.p.locator("#account").click()
        self.p.locator("#nickname").fill(NICK)
        self.p.locator("#passLM").fill(PASS)
    def submit_login(self):
        with self.p.expect_navigation(wait_until="domcontentloaded"):
            self.p.locator("#submitLM").click()
        self.p.locator("#account.online:enabled").wait_for()
    def login(self):
        self.fill_login()
        self.submit_login()

def browser_start(pw):
    # Fail closed even if a future test forgets to install a route.
    engine=os.environ.get("BROWSER","chromium")
    if engine in ("webkit","firefox"):
        browser_type=getattr(pw,engine)
        return browser_type.launch(executable_path=browser_type.executable_path,headless=True,
            proxy={"server":"http://127.0.0.1:1"})
    return pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None,
        args=["--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND",
              "--proxy-server=http://127.0.0.1:1","--proxy-bypass-list=<-loopback>"])
