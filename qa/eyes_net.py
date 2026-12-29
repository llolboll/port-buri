"""Dev build + real room RPC. Play full simultaneous friendly games over the real network."""
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,time
indices=[int(i) for i in sys.argv[1:]] or [4,3]
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='build'))
Thread(target=srv.serve_forever,daemon=True).start()
url='http://localhost:%d/PortBuri.html'%srv.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 contexts=[b.new_context(viewport={'width':1050,'height':692}) for _ in range(3)]
 log=[]
 pages=[None]*3
 def until(p,expr):
  deadline=time.monotonic()+52
  while time.monotonic()<deadline:
   if p.evaluate('!!('+expr+')'):return
   p.wait_for_timeout(145)
  raise AssertionError('timeout '+expr)
 def new(i,link=url):
  p=contexts[i].new_page()
  pages[i]=p
  p.set_default_timeout(51000)
  p.on('pageerror',lambda e:log.append(str(e)))
  p.on('console',lambda msg:print(i,msg.text[:120]) if msg.type=='warning' and ('Action' in msg.text or 'fallback' in msg.text) else None)
  p.add_init_script("""localStorage.setItem('buri.1.options',JSON.stringify({quality:0,motion:0,music:false,sound:false,botPace:2}));
  // Renderer is exercised separately in net.py. Avoid three concurrent software rasterizers.
  for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[name]=()=>{};""")
  p.goto(link,wait_until='domcontentloaded',timeout=88000)
  until(p,'window.portQA')
  if link!=url:
   p.click('#joinRoom')
   until(p,'portQA.online?.seat==='+str(i)+' && portQA.online.access')
  return p
 def status(p):return p.evaluate('portQA.online')
 def equal():
  games=[p.evaluate('portQA.game') for p in pages]
  for g in games:g.pop('time',None)  # Local elapsed playtime includes menu and rendering delay.
  assert games[0]==games[1]==games[2], [k for k in games[0] if not games[0][k]==games[1].get(k)==games[2].get(k)]
 def wait_all(expr):
  for p in pages:until(p,expr)
 try:
  h=new(0)
  h.evaluate('portQA.create(1,521147,60);portQA.game.first=portQA.game.active=1;portQA.play()')
  h.click('#netBar');h.click('#hostRoom')
  invite=url+'#'+h.input_value('#roomLink').split('#')[1]
  h.click('#toBoard')
  g=new(1,invite);z=new(2,invite)
  wait_all("portQA.online?.roster.every(t=>t==='here')")
  assert not status(h)['can'] and status(g)['can'] and not status(z)['can']
  equal()
  g.click('#netBar')
  assert not g.locator('#arcadeRoom').is_visible()
  g.click('#toBoard')
  before=g.evaluate('portQA.game')
  g.keyboard.press('v')
  until(g,'portQA.world.eyes.active')
  assert g.evaluate('portQA.world.eyes.index===1')
  assert all(q.evaluate('!portQA.world.eyes.active') for q in (h,z))
  assert g.locator('.povName').is_disabled()
  until(g,'portQA.world.eyes.input.locked||portQA.world.eyes.input.relative')
  g.mouse.move(847,385,steps=4)
  assert abs(g.evaluate('portQA.world.eyes.look'))>.1
  assert status(h)['rev']==status(g)['rev']
  equal()
  print('Independent deck view and locked seat')

  for arena in indices:
   print('Starting shared arena',arena)
   h.click('#netBar');h.click('#arcadeRoom')
   h.select_option('#roomArena',str(arena))
   h.click('#goArena')
   wait_all("portQA.trial?.phase==='intro'&&portQA.trial.t.type==="+str(arena))
   wait_all("portQA.online?.access")
   for p in (g,z):
    expect(p.locator('[data-act="ch:start"]')).to_be_disabled()
   h.click('[data-act="ch:start"]')
   wait_all("portQA.trial?.time>.05")
   until(g,'portQA.world.eyes.active&&portQA.world.eyes.index===1')
   assert all(q.evaluate('!portQA.world.eyes.active') for q in (h,z))
   g.mouse.click(410,367)
   until(g,'portQA.world.eyes.input.locked||portQA.world.eyes.input.relative')
   g.mouse.move(654,330,steps=6)
   assert abs(g.evaluate('portQA.world.eyes.look'))>.1
   aim=g.evaluate('portQA.world.eyes.input.aim()')
   if arena>=3:
    wait_all("document.querySelectorAll('.myCaptain').length===1")
    for p,k in zip(pages,['d','w','a']):
     p.keyboard.down(k)
     if p==g:p.mouse.down();p.wait_for_timeout(125);p.mouse.up()
     else:p.keyboard.press('Space')
    if arena in (3,4,7,8,9,10,12,14):until(h,'Math.abs(portQA.trial.game.players[1].aim*180/Math.PI-('+str(aim)+'))<.01')
    else:until(h,'portQA.trial.game.players[1].cool>0')
    g.keyboard.press('v')
    until(g,'!portQA.world.eyes.active')
    g.keyboard.press('v')
    until(g,'portQA.world.eyes.active')
    h.wait_for_timeout(420)
    for p,k in zip(pages,['d','w','a']):p.keyboard.up(k)
    until(h,'portQA.trial.game.players.every(p=>p.run>0)')
   else:
    for p in pages:p.keyboard.press('d' if arena==0 else 'Space')
   h.evaluate("portQA.call('ch:pause')")
   wait_all("portQA.trial?.paused")
   def snap(p):
    return p.evaluate('[portQA.trial.time,portQA.trial.pts,portQA.trial.game.players?.map(v=>[v.x,v.y,v.z,v.cool,v.bot,v.vx,v.vz,v.dx,v.dz,v.aim,[...v.pressed]]),portQA.trial.game.ball,portQA.trial.game.fuse,portQA.trial.game.boxes,portQA.trial.game.forts,portQA.trial.game.beam]')
   states=[snap(p) for p in pages]
   assert states[0]==states[1]==states[2],states
   for p in (g,z):expect(p.locator('[data-act="ch:resume"]')).to_be_disabled()
   h.click('[data-act="ch:resume"]')
   wait_all("portQA.trial?.phase==='live'&&!portQA.trial.paused&&portQA.trial.countdown===0")
   for p,k in zip(pages,['w','s','d']):
    p.keyboard.down(k);p.keyboard.press('q')
   h.wait_for_timeout(510)
   for p,k in zip(pages,['w','s','d']):p.keyboard.up(k)
   for p in pages:expect(p.locator('[data-act="ch:finish"]')).to_be_visible(timeout=164000)
   final=[snap(p) for p in pages]
   assert final[0]==final[1]==final[2],final
   for p in (g,z):expect(p.locator('[data-act="ch:finish"]')).to_be_disabled()
   h.click('[data-act="ch:finish"]')
   wait_all("!portQA.trial&&portQA.game.phase==='ready'&&portQA.online.access")
   equal()
   after=g.evaluate('portQA.game')
   for k in ['p','first','round','turn','active','tiles','phase','decks','log']:assert before.get(k)==after.get(k),k
   print('Finished',arena,final[0][:2])
  assert not log,log
  h.click('#netBar');h.click('#stopRoom');h.click('#confirmClose')
  wait_all('!portQA.online')
  print('PASS')
 except Exception:
  print('Errors',log[:3])
  for p in pages:
   try:
    if p and not p.is_closed():print('State',p.evaluate('[portQA.online,portQA.game?.phase,portQA.trial?.phase,portQA.trial?.time,portQA.trial?.paused,document.body.innerText.slice(-210)]'))
   except Exception:pass
  raise
 finally:b.close()
srv.shutdown()
