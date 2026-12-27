#!/usr/bin/env python3
"""Build a guest-only, double-clickable HTML file without external dependencies."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def resource(path):
    mime = {".png":"image/png",".wav":"audio/wav",".woff2":"font/woff2"}[path.suffix]
    return "data:"+mime+";base64,"+base64.b64encode(path.read_bytes()).decode("ascii")


def build():
    document = (ROOT/"index.html").read_text("utf-8")
    styles = re.findall(r'<link rel="stylesheet" href="([^"]+)">', document)
    scripts = re.findall(r'<script defer src="(app/[^"]+)"></script>', document)
    if not styles or not scripts:
        raise RuntimeError("Could not identify the script and style entries")
    document = re.sub(r'<link rel="(?:preload|stylesheet)"[^>]*>\n?', '', document)
    document = re.sub(r'<script defer src="[^"]+"[^>]*></script>\n?', '', document)
    css = "\n".join((ROOT/name).read_text("utf-8") for name in styles)
    for font in (ROOT/"assets/vendor").glob("*.woff2"):
        css = css.replace("../"+font.relative_to(ROOT).as_posix(),resource(font))
    css += """
    #account,#toolsNav{display:none!important}
    @media(max-width:860px){.tabs{grid-template-columns:repeat(3,minmax(0,1fr))}}
    """
    license_text=(ROOT/"assets/vendor/manrope-OFL.txt").read_text("utf-8").replace("-->","-- >")
    document=document.replace("</head>", "<!--\n"+license_text+"\n-->\n<style>"+css+"</style>\n</head>")
    document=document.replace("· v24</span>", "· v24 · Офлайн</span>")
    document=document.replace('id="introTitle" tabindex="-1" autofocus>Перед грою</h2>',
        'id="introTitle" tabindex="-1" autofocus>Перед грою</h2>'
        '<p>Офлайн-версія для гостя. Прогрес залежить від налаштувань сховища браузера. '
        'Для гри з акаунтом відкрий сайт.</p>')
    document=document.replace("assets/qr.png",resource(ROOT/"assets/qr.png"))
    inline, hashes = [], []
    for name in scripts:
        code=(ROOT/name).read_text("utf-8")
        if name=="app/account.js":
            code,count=re.subn(r"^const projectURL=.*publishable=.*?;$",
                "const projectURL='',publishable='';", code, flags=re.M)
            if count!=1:
                raise RuntimeError("Account configuration changed")
        if name=="app/session.js":
            code=code.replace("if(location.hash==='#tools')showTools();","")
            code=code.replace("initAccount();","account.hidden=true;")
        if name=="app/chase.js":
            voices=[resource(ROOT/f"assets/voice-{i}.wav") for i in (0,1)]
            code=code.replace("fetch('assets/voice-'+id+'.wav',", "fetch("+json.dumps(voices)+"[id],")
        for asset in (ROOT/"assets").rglob("*.png"):
            path=asset.relative_to(ROOT).as_posix()
            if path in code:code=code.replace(path,resource(asset))
        if "</script" in code.lower() or "assets/" in code:
            raise RuntimeError("Unexpected resource or script delimiter in "+name)
        encoded = base64.b64encode(hashlib.sha256(code.encode("utf-8")).digest()).decode("ascii")
        hashes.append("'sha256-"+encoded+"'")
        inline.append("<script>"+code+"</script>")
    csp=("default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; "
         "style-src 'unsafe-inline'; font-src data:; img-src data: blob:; "
         "media-src data: blob:; connect-src data:; script-src "+" ".join(hashes))
    document=re.sub(r'http-equiv="Content-Security-Policy" content="[^"]+"',
        'http-equiv="Content-Security-Policy" content="'+csp+'"',document)
    document=document.replace("</body>","\n".join(inline)+"\n</body>")
    if any(x in document for x in ("supabase.co","assets/","<script defer","initAccount();")):
        raise RuntimeError("Unexpected dependency or remote configuration in offline build")
    return document


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path,nargs="?",default=ROOT/"dist/andrii-v24-offline.html")
    target=parser.parse_args().output
    if target.resolve()==ROOT/"index.html" or target.suffix!=".html":
        parser.error("Choose a separate .html filename for the offline edition")
    html=build()
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(html.encode("utf-8"))
    print("Offline file",target,"bytes",target.stat().st_size)
