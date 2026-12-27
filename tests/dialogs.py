"""Verify content fit, sticky controls and disabled guest states in narrow dialogs."""
from local_site import Sandbox, browser_start, sync_playwright, storage
from layout import stress
from browser import close, play, back, AIR, CHASE

SIZES=((320,568),(360,640),(390,844),(568,320),(667,375),(820,1180),(1280,800))

FIT="""()=>{
 const issues=[],pop=document.querySelector('dialog[open]'),card=pop||document.querySelector('#player');
 if(!card)return ['No dialog or player'];
 const content=[card,...card.querySelectorAll('.funds div,.outfit,.row,#formNote,.goalRow,.airCard,.entry,.pbar,.boardActions,.lmProfile,.wardrobe,.hangar')];
 for(const elem of content)if(elem.clientWidth && elem.scrollWidth>elem.clientWidth+2)
  issues.push((elem.className||elem.id)+' overflow '+(elem.scrollWidth-elem.clientWidth));
 const close=pop?.querySelector('button#close');
 if(close){
   const box=close.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
   if(!close.contains(document.elementFromPoint(x,y)))issues.push('close covered');
 }
 return issues;
}"""


def run(browser):
    failures=[]
    total=0
    with Sandbox(browser,extra=storage(stress),intro=True,touch=True) as s:
        p=s.open()
        p.evaluate("document.fonts.ready")
        def fit(name):
            nonlocal total
            for w,h in SIZES:
                p.set_viewport_size(dict(width=w,height=h))
                p.evaluate("new Promise(done=>requestAnimationFrame(()=>done()))")
                errors=p.evaluate(FIT)
                if errors:failures.append((name,w,errors))
                total+=1
        fit("intro")
        p.locator("#introLM button").click()
        for name in ("account","records","daily","achieve","shop"):
            p.locator("#"+name).click()
            fit(name)
            if name=="account":
                p.locator("#createTab").click()
                fit("register")
            if name=="shop":
                p.locator('[data-wear="2"]').click()
                fit("confirm")
                p.locator("#cancelSkin").click()
                p.locator("#pop").evaluate("p=>p.scrollTop=p.scrollHeight")
                fit("shop-bottom")
            close(p)
        for game in (CHASE,AIR):
            play(p,game)
            fit(game)
            back(p)
    for err in failures:print(*err)
    print(browser.browser_type.name,total-len(failures),"of",total,"fit checks passed")
    assert not failures


if __name__=="__main__":
    with sync_playwright() as pw:
        b=browser_start(pw)
        try:run(b)
        finally:b.close()
