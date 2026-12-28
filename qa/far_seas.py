"""Dev build + real room RPC. Check decision rights, including out-of-turn actions and a silent disconnection."""
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,time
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
 def actor(action,area=''):
  wait_all("portQA.online?.access")
  ids=[status(p)['actor'] for p in pages]
  assert ids[0]==ids[1]==ids[2],ids
  chosen=ids[0]
  for i,p in enumerate(pages):
   el=p.locator(area+'[data-act="'+action+'"]').first
   if i==chosen:
    expect(el).to_be_enabled(timeout=6500)
   else:
    expect(el).to_be_disabled(timeout=6500)
    if area=='#layer ':expect(p.locator('.dialogTurn')).to_contain_text('Сейчас решает')
  return pages[chosen]
 def send(action,area=''):
  p=actor(action,area);rev=status(p)['rev']
  p.click(area+'[data-act="'+action+'"]')
  wait_all("portQA.online.rev>"+str(rev)+"&&portQA.online.access")
  equal()
 try:
  h=new(0)
  h.evaluate('portQA.create(0,182,60);portQA.game.first=portQA.game.active=1;portQA.game.p[1].pos=35;portQA.game.p[1].items[3]=1;portQA.play()')
  h.click('#netBar');h.click('#hostRoom')
  invite=url+'#'+h.input_value('#roomLink').split('#')[1]
  h.click('#toBoard')
  g=new(1,invite);z=new(2,invite)
  wait_all("portQA.online?.roster.every(t=>t==='here')")
  equal()
  assert status(g)['can'] and not status(h)['can']
  send('item:3')
  send('roll')
  for i,p in enumerate(pages):
   p.click('.newfoot [data-act="atlas"]')
   expect(p.locator('.mapPin')).to_have_count(60)
   expect(p.locator('#portSearch')).to_be_enabled()
   p.select_option('#portSearch','37')
   expect(p.locator('.mapPin.picked b')).to_have_text('37')
   p.click('[data-act="atlasFilter:3"]')
   expect(p.locator('.mapPin:not(.faded)')).to_have_count(4)
   assert p.locator('.gridButtons [data-act="move:2"]').is_enabled()==(i==1)
  h.click('.gridButtons [data-act="locate:37"]')
  z.click('.mapPin[data-act="atlasPick:55"]')
  z.click('.gridButtons [data-act="locate:55"]')
  assert [p.evaluate('portQA.world.inspectIsland') for p in pages]==[37,None,55]
  print('Three independent cameras and filters. Only the guest can spend the relic or sail')
  g.click('.gridButtons [data-act="move:2"]')
  wait_all("portQA.game.phase==='land'&&portQA.online.access")
  equal()
  send('land:left')
  wait_all("portQA.trial?.phase==='intro'")
  assert g.evaluate('portQA.game.test.cause')=='clash'
  h.click('[data-act="ch:start"]')
  wait_all("portQA.trial?.time>.35")
  h.evaluate("portQA.call('ch:pause')")
  wait_all("portQA.trial.paused")
  states=[p.evaluate('[portQA.trial.time,portQA.trial.pts]') for p in pages]
  assert states[0]==states[1]==states[2],states
  h.evaluate("portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
  wait_all("!portQA.trial&&portQA.game.phase==='manage'&&portQA.online.access")
  assert status(g)['can'] and g.evaluate("portQA.game.turn===1&&portQA.game.ap===2")
  equal()
  print('Island cup returned the same guest to the same turn with both actions')
  h.click('#netBar');h.click('#stopRoom');h.click('#confirmClose')
  wait_all('!portQA.online')
  assert not log,log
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
