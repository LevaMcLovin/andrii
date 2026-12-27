"""Checks original assets, startup resources and basic static deployment invariants."""
import argparse
import base64
from collections import Counter
import gzip
import hashlib
from html.parser import HTMLParser
from pathlib import Path
import re
import wave
from local_site import Sandbox, browser_start, sync_playwright, ROOT

V23 = "aca424c9681825dc4eb30f6cc130e096c3b5ccec1f381a0112f6bbac750cb441"
BASE_BYTES = 1123205


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[]
        self.scripts=[]
        self.policy=""

    def handle_starttag(self,tag,attributes):
        attrs=dict(attributes)
        if attrs.get("id"):self.ids.append(attrs["id"])
        if attrs.get("http-equiv")=="Content-Security-Policy":
            self.policy=attrs["content"]
        if tag=="script":self.scripts.append(attrs)
        assert not any(k.startswith("on") for k in attrs),tag


def original_assets(older):
    source=older.read_bytes()
    assert hashlib.sha256(source).hexdigest()==V23,"Not the original v23 file"
    images=list((ROOT/"assets").rglob("*.png"))
    voices=list((ROOT/"assets").glob("*.wav"))
    assert len(images)==8 and len(voices)==2
    for path in images:
        assert base64.b64encode(path.read_bytes()) in source,path
    for path in voices:
        with wave.open(str(path),"rb") as voice:
            assert (voice.getnchannels(),voice.getsampwidth(),voice.getframerate())==(1,2,24000)
            assert base64.b64encode(voice.readframes(voice.getnframes())) in source,path
    print("Byte-identical v23 artwork, QR code, six skins and PCM for both voices")


def check_scripts():
    page=Markup()
    page.feed((ROOT/"index.html").read_text("utf-8"))
    assert len(set(page.ids))==len(page.ids),[i for i,n in Counter(page.ids).items() if n>1]
    assert page.scripts and "script-src 'self'" in page.policy and "'unsafe-eval'" not in page.policy
    assert "form-action 'none'" in page.policy
    assert "default-src 'none'" in page.policy
    for script in page.scripts:
        path=script["src"]
        assert "defer" in script and re.fullmatch(r"(?:app|assets/vendor)/[\w.-]+\.js",path),path
        contents=(ROOT/path).read_bytes()
        if "/vendor/" in path:
            assert script["integrity"]=="sha384-"+base64.b64encode(hashlib.sha384(contents).digest()).decode("ascii")
    print("Markup IDs unique. Only local scripts. SDK integrity matches.")


def check_load():
    with sync_playwright() as pw:
        b=browser_start(pw)
        try:
            with Sandbox(b,intro=True) as s:
                p=s.open()
                p.evaluate("document.fonts.ready")
                p.locator("#introLM button").click()
                p.evaluate("Promise.all(Array.from(document.images).map(img=>img.decode()))")
                assert not s.calls
                assert not [a for a in s.assets if a.endswith(".wav") or a.startswith("assets/skins/")]
                assert "assets/dnipro.png" in s.assets
                contents=[(ROOT/a).read_bytes() for a in s.assets]
                raw=sum(map(len,contents))
                estimate=sum(len(gzip.compress(data,mtime=0)) for data in contents)
                print(b.browser_type.name,len(contents),"local requests.",raw,"uncompressed bytes.",
                      round(100*(1-raw/BASE_BYTES),1),"% smaller than v23 HTML alone.")
                print(estimate,"bytes if each file were gzip-compressed separately (estimate only).")
                assert raw<BASE_BYTES/2
        finally:b.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--v23",type=Path,help="Optional path to index.html at commit 11b8263")
    args=parser.parse_args()
    if args.v23:original_assets(args.v23)
    check_scripts()
    check_load()
