"""Optional axe-core audit. Provide a local copy with AXE_PATH."""
import os
from local_site import Sandbox,browser_start,sync_playwright,saved
from games import hints

def run(b,w,h):
  with Sandbox(b,width=w,height=h,touch=w<500,intro=True) as s:
    p=s.p
    p.add_init_script(path=os.environ["AXE_PATH"])
    s.open()
    found=[]
    def scan(name):
      p.evaluate('document.fonts.ready')
      p.wait_for_timeout(90)
      violations=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']})).violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,2).map(n=>[n.target,n.failureSummary])])""")
      print(w,name,len(violations))
      for v in violations:
        print(v)
        found.append(v)
    scan('intro')
    p.locator('#introLM button').click()
    scan('home')
    for id in ('account','records','daily','achieve','shop'):
      p.locator('#'+id).click()
      scan(id)
      if id=='account':
        p.locator('#createTab').click()
        scan('register')
      p.locator('#close').click()
    for game in ('beacons','mobilizitsiia','airmail'):
      p.locator('[data-game='+game+'] .play').click()
      scan(game)
      if game=='beacons':
        p.locator('#hint').click()
        p.locator('#restart').click()
        scan('reset-puzzle')
        p.locator('#keepLight').click()
        hints(p)
        scan('puzzle-won')
        p.locator('#close').click()
      if game=='mobilizitsiia':
        p.locator('#menu').click()
        scan('pause-menu')
        p.locator('#resumeGame').click()
      p.locator('#back').click()
      p.wait_for_timeout(200)
    p.locator('#toolsNav').click()
    scan('tools')
    p.locator('#openRoulette').click()
    scan('roulette')
    p.locator('#all').click()
    s.progress=saved(p.evaluate('dayKey()'))
    s.login()
    p.locator('#account').click()
    scan('profile')
    p.locator('#close').click()
    p.locator('#shop').click()
    p.locator('[data-wear="2"]').click()
    scan('confirm-skin')
    p.locator('#cancelSkin').click()
    p.locator('#close').click()
    p.locator('#toolsNav').click()
    scan('tools-signed-in')
    p.locator('#openRoulette').click()
    scan('roulette-signed-in')
    return found

if __name__=='__main__':
  with sync_playwright() as pw:
    b=browser_start(pw)
    try: errors=run(b,390,844)+run(b,1280,840)
    finally:b.close()
    if errors:raise SystemExit(1)
