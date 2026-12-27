from local_site import Sandbox, sync_playwright, browser_start, storage
from pathlib import Path
import os,sys
SIZES=[(320,568),(360,640),(365,740),(366,740),(375,667),(390,844),(410,890),(411,890),
 (430,932),(480,800),(540,720),(560,760),(561,780),(568,320),(630,680),(667,375),(700,720),
 (720,850),(721,810),(750,750),(768,1024),(800,900),(820,1180),(844,390),(860,850),(861,900),
 (920,540),(940,780),(980,750),(981,780),(1000,800),(1024,768),(1080,790),(1081,720),
 (1140,850),(1200,850),(1201,840),(1250,880),(1280,720),(1366,900),(1440,900),(1920,1080)]
CHECK="""([pairs,sizes])=>{
 const errs=[],box=a=>document.querySelector(a)?.getBoundingClientRect();
 for(const button of document.querySelectorAll('#pocket,#missions button,#toggleSearch,#hint,#restart,#shuffleBoard')){
  const rect=button.getBoundingClientRect();
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  if(!rect.width||!rect.height||y<0||y>=innerHeight||button.closest('[hidden]')||button.matches('body.playing header *'))continue;
  if(!button.contains(document.elementFromPoint(x,y)))errs.push(button.id+' covered');
 }
 if(document.documentElement.scrollWidth>innerWidth+1)errs.push('page-overflow');
 for(const [a,b] of pairs){
  const x=box(a),y=box(b);
  if(!x?.width||!y?.width)continue;
  if(Math.min(x.right,y.right)>Math.max(x.left,y.left)+1 &&
     Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1)errs.push(a+' & '+b);
 }
 for(const s of sizes){
   const el=document.querySelector(s),x=box(s);
   if(!x?.width)continue;
   if(x.right>innerWidth+1 || x.left<-1 || el.scrollWidth>el.clientWidth+2)errs.push(s+' width '+(el.scrollWidth-el.clientWidth));
 }
 return errs
}"""
pairs=[['#pocket','.shelfHead h1'],['#pocket','#sound'],['#missions','#toggleSearch'],
    ['#account','#sound'],['.featureStatus','.featured .cardHeading h2'],['.brand','.tools'],
    ['#pocket span:first-child','#pocket span:nth-child(2)'],['#pocket span:nth-child(2)','#pocket span:nth-child(3)'],
    ['#missions','#searchBox'],['.tabs','.tools'],['.tabs','.brand']]
checks=['#list','.shelfHead','.brand','.tabs','.bar','#pocket','.tools','#missions',
    '.arcade','.featured','.arcade .copy','.arcade .actions','.featured .actions','.record']
stress={"dnipro.wallet.1":"9999999","dnipro.wallet.2":"239501412","dnipro.wallet.3":"170805",
    "dnipro.best":"1234","night.best":"5300"}
folder=Path(os.environ.get("SCREENSHOTS","/tmp"))
def sweep(b):
  failures=[]
  for big in [False,True]:
    with Sandbox(b,extra=storage(stress) if big else "") as s:
      p=s.open()
      if big:p.locator('#account span').evaluate("e=>e.textContent='Мандрівник_із_Карпат25'")
      p.evaluate("document.fonts.ready")
      for w,h in SIZES:
        p.set_viewport_size({'width':w,'height':h})
        errs=p.evaluate(CHECK,[pairs,checks])
        if errs:failures.append(('catalog',big,w,errs))
        if os.environ.get("SCREENSHOTS") and big and w in (320,366,390,560,861,981,1081,1201,1366):
          s.shot(folder/f'stress-{w}.png')
      if big:continue
      p.locator('[data-game=beacons] .play').click()
      for mode in [5,6]:
        if mode==6:p.locator('[data-size="6"]').click()
        for w,h in SIZES:
          p.set_viewport_size({'width':w,'height':h})
          errs=p.evaluate(CHECK,[[['.boardFrame','.sizes'],['.boardFrame','.lightBottom']],['#lights','.lightLayout','.pbar','.lightStats','.sizes','.boardActions']])
          shape=p.locator(".boardFrame").bounding_box()
          if abs(shape["width"]-shape["height"])>1:errs.append("board not square")
          yy=p.locator("#restart").bounding_box()
          if yy['y']+yy['height']>h+1:errs.append('actions below fold')
          if mode==6:
            extra=p.locator("#shuffleBoard").bounding_box()
            if extra['y']+extra['height']>h+1:errs.append('shuffle below fold')
          if errs:failures.append(('game',mode,w,errs))
      p.locator('#back').click()
      p.locator('#toolsNav').click()
      for tab in ('upgrader','roulette'):
        if tab=='roulette':p.locator('#openRoulette').click()
        for w,h in SIZES:
          p.set_viewport_size({'width':w,'height':h})
          errs=p.evaluate(CHECK,[[],['#toolsPage','#'+tab,'#toolTiles','#upgrader .columns','#upgrader .settings','#roulette .rl-game','#roulette .rl-bottom']])
          if errs:failures.append((tab,False,w,errs))
          if os.environ.get("SCREENSHOTS") and w in (320,390,700,1280):
            s.shot(folder/f'{tab}-{w}.png',True)
  for f in failures:print(*f)
  total=len(SIZES)*6
  print(f'{total-len(failures)} of {total} layout checks passed.')
  return not failures
if __name__=='__main__':
 with sync_playwright() as pw:
  b=browser_start(pw)
  try:ok=sweep(b)
  finally:b.close()
  if not ok:sys.exit(1)
