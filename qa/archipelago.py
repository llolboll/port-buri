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
  p.mouse.move(2,2)
  p.evaluate("portQA.redraw()")
  p.wait_for_timeout(160)
  p.screenshot(animations="disabled",path='qa/'+name+'.png')
  print(name,p.evaluate("[portQA.game?.tiles.length,portQA.world.pixels,portQA.world.inspectIsland,portQA.dialog]"),flush=True)
  assert not errors,errors[:3]
 p.click('[data-act=new]')
 shot('setup28')
 assert p.locator('[data-act="chartSize:60"].primary').count()==1
 p.evaluate("portQA.create(0,182,60)")
 assert p.evaluate("portQA.game.tiles.length===60&&portQA.world.islands.length===60")
 shot('voyage28')
 for i in [int(v) for v in sys.argv[1:]] or [39,45,52,55]:
  p.evaluate("i=>portQA.call('locate:'+i)",i)
  shot('port'+str(i))
  assert p.evaluate('portQA.world.inspectIsland')==i
 p.evaluate("let w=portQA.world;w.full=true;w.focusOnly=false;w.inspectIsland=null;w.position();w.project()")
 shot('grand28')
 p.evaluate("portQA.call('atlas')")
 shot('atlas28')
 p.evaluate("portQA.call('close');portQA.call('roll')")
 shot('course28')
 assert not errors,errors[:3]
 print('PASS')
 b.close()
