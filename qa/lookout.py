"""Visual QA on a dev build. Exercises the actual arena selector, rendering and result."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1440,'height':860})
 p.set_default_timeout(59000)
 errors=[]
 p.on('console',lambda msg:print(msg.text[:240]) if msg.type in ['error','warning'] and not 'WebGL' in msg.text else None)
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,sound:false,music:false}))")
 p.goto((Path('build/PortBuri.html').resolve().as_uri())+'#still',wait_until='domcontentloaded')
 p.locator('[data-act=practice]').wait_for()
 def shot(name):
  if p.evaluate('portQA.world.eyes.active'):p.keyboard.press('r')
  p.evaluate("portQA.redraw()")
  p.wait_for_timeout(160)
  p.screenshot(animations="disabled",path='qa/'+name+'.png')
  print(name,p.evaluate("[portQA.game?.tiles.length,portQA.world.eyes.active,portQA.world.eyes.kind,portQA.world.eyes.index]"),flush=True)
  assert not errors,errors[:3]
 try:
  p.evaluate("portQA.create(0,182,60);portQA.redraw()")
  orig=p.evaluate("portQA.game")
  p.locator('.povToggle').click(timeout=6000)
  shot('deck29')
  assert p.evaluate("portQA.world.eyes.active&&portQA.world.eyes.cam.isPerspectiveCamera")
  p.mouse.move(682,395,steps=6)
  assert abs(p.evaluate('portQA.world.eyes.look'))>.3
  p.keyboard.press('r')
  p.keyboard.press('Escape')
  p.click('.povName',timeout=6500)
  shot('deck29b')
  assert p.evaluate('portQA.world.eyes.index===1')
  p.keyboard.press('v')
  p.evaluate("portQA.redraw()")
  assert p.evaluate("!portQA.world.eyes.active") and p.evaluate('portQA.game')==orig
  p.keyboard.press('v')
  p.evaluate("portQA.redraw()")
  for i in [55,45,52,39]:
   p.evaluate('i=>{portQA.game.p[0].pos=i;portQA.play();portQA.redraw()}',i)
   shot('deck'+str(i))
  p.evaluate("portQA.call('home');portQA.redraw();portQA.call('practice');portQA.call('spar:3')")
  for i in [int(v) for v in sys.argv[1:]] or (3,4,5,6,7,10,0):
   p.evaluate("""i=>{
    portQA.call('playTrial:1:'+i)
    let t=portQA.trial
    t.t.seed=48391+i
    portQA.call('ch:start')
    if(!t.channel)throw Error('Missing arena')
    portQA.tick(3.55)
    portQA.redraw()
   }""",i)
   if not p.evaluate('portQA.world.eyes.active'):p.keyboard.press('v')
   shot('eyes'+str(i)+'-v30')
   if i==14:
    assert p.evaluate('()=>{const t=portQA.trial,g=t.game,m=g.players[0],q=g.course[m.gate];return Math.abs(portQA.world.eyes.angle-Math.atan2(q.x-m.x,m.z-q.z))<.001}')
   assert p.evaluate('portQA.world.eyes.active')
   if i>=3:
    p.keyboard.down('w')
    p.evaluate("portQA.tick(.36)")
    p.keyboard.up('w')
    assert p.evaluate("!portQA.trial.game.players[0].pressed.size")
   p.keyboard.press('v')
   p.evaluate("""()=>{
    if(portQA.world.eyes.active)throw Error('Cannot exit camera')
    let t=portQA.trial
    if(t.mode==='action')t.game.players.forEach(p=>{p.bot=true})
    while(t.phase==='live')t.tick(1/30,true)
    portQA.call('ch:finish');portQA.redraw()
   }""")
  print('PASS')
 except Exception:
  print('errors',errors[:3],p.evaluate('document.body.innerText.slice(-250)'))
  raise
 finally:b.close()
