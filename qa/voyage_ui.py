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
 p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,motion:0,sound:false,music:false,botPace:2}))")
 p.goto((Path('build/PortBuri.html').resolve().as_uri())+'#still',wait_until='domcontentloaded')
 p.locator('[data-act=practice]').wait_for()
 def shot(name):
  p.mouse.move(2,2)
  p.evaluate("portQA.redraw()")
  p.wait_for_timeout(160)
  p.screenshot(animations="disabled",path='qa/'+name+'.png')
  print(name,p.evaluate("[portQA.game?.tiles.length,portQA.world.pixels,portQA.world.inspectIsland,portQA.dialog]"),flush=True)
  assert not errors,errors[:3]
 def click(a):
  p.locator('[data-act="'+a+'"]:visible:not([inert] *)').first.click(timeout=6500)
 try:
  click('new')
  for n in (28,36,60):
   click('chartSize:'+str(n))
   assert p.evaluate('portQA.pref.chartSize')==n
  click('start')
  assert p.evaluate('portQA.game.tiles.length')==60
  p.keyboard.press('Escape')
  click('saves');click('store:1')
  saved=p.evaluate("JSON.parse(localStorage.getItem('buri.1.slot1'))")
  assert len(saved['tiles'])==60
  click('close')
  click('roll')
  p.keyboard.press('Escape')
  click('saves');click('load:1')
  if p.locator('[data-act="restore"]').count():click('restore')
  assert p.evaluate('portQA.game')==saved
  p.reload()
  click('continue')
  assert p.evaluate('portQA.game')==saved
  print('Reload and manual save passed')
  p.evaluate("portQA.create(0,182,60);portQA.game.p[0].items=[1,1,1,1];portQA.play()")
  click('roll');click('item:3')
  assert p.evaluate('portQA.game.itemUsed===3')
  click('atlas');click('atlasFilter:1')
  shot('route28')
  for w,h in [(1280,720),(1024,640),(1600,900)]:
   p.set_viewport_size({'width':w,'height':h})
   m=p.evaluate("""()=>{const v=document.querySelector('.nautical .scroll'),a=[...v.querySelectorAll('.mapPin b')].map(e=>e.getBoundingClientRect());return [v.scrollWidth-v.clientWidth,v.scrollHeight-v.clientHeight,a.filter((r,i)=>a.some((q,j)=>i!==j&&Math.hypot((q.left-r.left),(q.top-r.top))<r.width*.88)).length]}""")
   print(w,h,m)
   assert m[0]<=1 and m[2]==0,m
  p.select_option('#portSearch','8')
  p.click('.gridButtons [data-act="move:8"]')
  assert p.evaluate("portQA.game.found===0&&portQA.game.p[0].items[0]===2")
  shot('discovery28')
  print('Travel, inventory, atlas and cache passed')
  p.evaluate("portQA.call('home')")
  assert p.evaluate("localStorage.getItem('buri.1.slot0')")
  # New isolated browser profile for the tutorial. No campaign or network credentials.
  p=b.new_page(viewport={'width':1280,'height':720})
  p.set_default_timeout(12000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:0,motion:0,sound:false,music:false}))")
  p.goto(Path('build/PortBuri.html').resolve().as_uri()+'#still')
  click('learn')
  for action in ('roll','move:2','land:buy','portfolio','build:2:0','contracts'):
   click(action)
  click('order:0:'+str(p.evaluate('portQA.game.orders[0].id')))
  click('end')
  p.locator('[data-act="ch:start"]').wait_for(timeout=65000)
  click('ch:start')
  p.evaluate("portQA.tick(85)")
  click('ch:finish')
  assert p.evaluate("portQA.game.phase==='chapter'")
  click('leaveLesson')
  assert p.evaluate("localStorage.getItem('buri.1.slot0')===null")
  print('Isolated tutorial with bots complete')
  assert not errors,errors[:3]
  print('PASS')
 except Exception:
  print(errors[:3],p.evaluate('document.body.innerText.slice(-330)'))
  p.screenshot(animations="disabled",path='qa/ui28-error.png')
  raise
 finally:b.close()
