"""Exercise native Pointer Lock, free look, cursor release and a restricted webview."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,math,time
real='--render' in sys.argv
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 for restricted in (False,True):
  p=b.new_page(viewport={'width':1366,'height':768})
  p.set_default_timeout(39000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,sound:false,music:false,motion:0}))")
  if restricted:p.add_init_script('Object.defineProperty(HTMLCanvasElement.prototype,"requestPointerLock",{value:undefined})')
  if not real:p.add_init_script("for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[name]=()=>{}")
  p.goto((Path('build/PortBuri.html').resolve().as_uri())+'#still',wait_until='domcontentloaded')
  p.locator('[data-act=practice]').wait_for()
  def eye(expr):return p.evaluate('()=>{const e=portQA.world.eyes;return '+expr+'}')
  def until(expr):
   end=time.monotonic()+9
   while time.monotonic()<end:
    if eye(expr):return
    p.wait_for_timeout(55)
   raise AssertionError((expr,errors,eye('[e.first,e.active,e.available,e.input.locked,e.input.relative,e.look,e.kind]')))
  def raw(x,y,n=1):
   p.evaluate('([x,y,n])=>{for(let i=0;i<n;i++)document.querySelector("#sea").dispatchEvent(new MouseEvent("mousemove",{bubbles:true,clientX:666,clientY:360,movementX:x,movementY:y,buttons:0}))}',[x,y,n])
  try:
   p.evaluate('portQA.create(1,182,60);portQA.redraw()')
   p.mouse.move(700,300)
   p.keyboard.press('v')
   until('e.input.locked||e.input.relative')
   print('locked / fallback',eye('[e.input.locked,e.input.relative]'))
   assert eye('e.input.relative')==restricted
   p.mouse.move(890,322,steps=4)
   print('native mouse delta',eye('e.look'))
   before=eye('e.look')
   raw(125,2,65)
   assert abs(eye('e.look')-before)>math.tau*3
   raw(0,-300,4)
   assert -.1<eye('e.pitch')<=.991
   if restricted:
    p.mouse.move(1365,380)
    until('e.input.edge===1')
    start=eye('e.look')
    p.wait_for_timeout(350)
    assert eye('e.look')>start
   p.keyboard.press('r')
   if not restricted:assert abs(eye('e.look'))<.01
   p.keyboard.press('Escape')
   until('!e.input.locked&&!e.input.relative')
   assert eye('e.active&&!portQA.dialog')
   prev=eye('e.look');raw(-267,0)
   assert eye('e.look')==prev
   p.click('.povName')
   assert eye('e.index===1')
   p.mouse.click(687,351)
   until('e.input.locked||e.input.relative')
   p.mouse.click(681,330,button='right')
   until('!e.input.locked&&!e.input.relative')
   p.keyboard.press('v')
   assert not eye('e.active')
   p.evaluate("portQA.call('home');portQA.call('practice');portQA.call('spar:3');portQA.call('playTrial:1:13');portQA.call('ch:start');portQA.tick(3.55)")
   until('e.available')
   p.keyboard.press('v')
   until('e.active&&(e.input.locked||e.input.relative)')
   p.keyboard.down('w')
   raw(91,0,9)
   p.keyboard.up('w')
   p.mouse.click(618,380)
   p.evaluate("portQA.tick(.15)")
   y=eye('portQA.trial.game.players[0].y')
   print('jump',y)
   assert y>.1
   assert eye('!portQA.trial.game.players[0].pressed.size')
   p.keyboard.press('Escape')
   until('!e.input.locked&&!e.input.relative')
   assert eye('!portQA.trial.paused&&e.active')
   p.click('[data-act="ch:pause"]')
   until('portQA.trial.paused&&!e.available')
   p.click('[data-act="ch:resume"]')
   until('e.available')
   p.mouse.click(700,399)
   until('e.input.locked||e.input.relative')
   p.keyboard.press('v')
   until('!e.active&&!e.input.locked')
   assert not errors,errors
   print('PASS mouse',restricted)
  except Exception:
   print('errors',errors,eye('[e.kind,e.available,e.active,e.input.locked,e.input.relative,e.input.edge,e.look,e.pitch]'))
   raise
  finally:p.close()
 b.close()
