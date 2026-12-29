"""Visual QA on a dev build. Exercises the actual arena selector, rendering and result."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1366,'height':768})
 p.set_default_timeout(59000)
 errors=[]
 p.on('console',lambda msg:print(msg.text[:240]) if msg.type in ['error','warning'] and not 'WebGL' in msg.text else None)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,sound:false,music:false}))")
 p.goto((Path('build/PortBuri.html').resolve().as_uri())+'#still',wait_until='domcontentloaded')
 p.locator('[data-act=practice]').wait_for()
 p.evaluate("portQA.pref.looks=[{skin:2,sail:1},{skin:1,sail:2},{skin:5,sail:3}];portQA.call('practice');portQA.call('spar:3')")
 assert p.locator('[data-act^="playTrial:1:"]').count()==16
 p.screenshot(animations="disabled",path='qa/choices30.png')
 for i in [int(k) for k in sys.argv[1:]] or range(8,16):
  p.evaluate("""i=>{
    portQA.call('playTrial:1:'+i)
    let t=portQA.trial
    t.t.seed=48391+i
    portQA.call('ch:start')
    if(!t.channel)throw Error('Missing arena')
    // Take the screenshot from real simulated controls, with deterministic practice opponents.
    t.game.players.forEach(p=>p.bot=true)
    portQA.tick([3.5,4.3,4.5,3.8,6.2,5.51,4.66,6.3][i-8]||2.8)
    t.game.players.forEach(p=>{p.bot=false;p.pressed.clear()})
    portQA.tick(.03)
   }""",i)
  p.screenshot(animations="disabled",path='qa/arena'+str(i)+'-v30.png')
  print(i,p.evaluate('[portQA.trial.data.name,portQA.trial.pts,document.querySelector("#arenaStatus").textContent]'))
  p.evaluate("""()=>{
    const t=portQA.trial
    t.game.players.forEach(p=>p.bot=true)
    while(t.phase==='live')t.tick(1/30,true)
    if(t.phase!=='result'||t.pts.length!==3||t.pts.some(x=>!Number.isInteger(x)))throw Error('Invalid result')
    portQA.call('ch:finish')
   }""")
  assert p.locator('[data-act^="playTrial:1:"]').count()==16,errors
 assert not errors,errors
 print('PASS')
 b.close()
