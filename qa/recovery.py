"""Dev build + real room RPC. Simulate a network cut and restart in a separate tab."""
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,time
arena=int(sys.argv[1]) if len(sys.argv)>1 else 10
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
 def depart(i):
  pages[i].context.set_offline(True)
  pages[i].close()
 def back(i):
  contexts[i].set_offline(False)
  return new(i,invite)
 try:
  h=new(0)
  h.evaluate('portQA.create(1,521147);portQA.game.first=portQA.game.active=0;portQA.play()')
  h.click('#netBar');h.click('#hostRoom')
  invite=url+'#'+h.input_value('#roomLink').split('#')[1]
  h.click('#toBoard')
  g=new(1,invite);z=new(2,invite)
  wait_all("portQA.online?.roster.every(t=>t==='here')")
  assert status(h)['can'] and not status(g)['can'] and not status(z)['can']
  equal()
  print('All seats and board OK. Disconnecting first captain during their turn')
  old=status(g)['epoch']
  depart(0)
  until(g,"portQA.online.host&&portQA.online.roster[0]==='away'")
  assert status(g)['epoch']>old
  until(g,"portQA.online.rev>0 && portQA.online.actor!==0 && portQA.online.access")
  until(g,'portQA.game.botLog.length>0')
  print('Bot substituted',g.evaluate("portQA.game.botLog.map(e=>e.kind)"))
  assert not g.evaluate("portQA.game.p[0].bot||portQA.game.p[0].debt>0||portQA.game.botLog.some(e=>['loan','sell'].includes(e.kind))")
  h=back(0)
  wait_all("portQA.online.roster.every(t=>t==='here') && portQA.online.leader===1")
  equal()
  assert not status(h)['host']
  print('Same invitation and profile reclaimed captain 1 with unchanged game')
  wait_all("portQA.game.phase==='ready'")
  original=g.evaluate("portQA.game")
  g.click('#netBar');g.click('#arcadeRoom')
  g.select_option('#roomArena',str(arena))
  g.click('#goArena')
  wait_all("portQA.trial?.phase==='intro'")
  assert g.locator('[data-act="ch:start"]').is_enabled() and not h.locator('[data-act="ch:start"]').is_enabled()
  g.click('[data-act="ch:start"]')
  wait_all("portQA.trial?.time>.4")
  for p,k in zip(pages,['d','w','a']):p.keyboard.down(k)
  z.wait_for_timeout(470)
  for p,k in zip(pages,['d','w','a']):p.keyboard.up(k)
  until(g,'portQA.trial.time>2.6')
  t=g.evaluate('portQA.trial.time')
  print('Disconnecting second leader mid-arena at',round(t,1))
  depart(1)
  until(h,"portQA.online.host&&portQA.online.roster[1]==='away'&&portQA.online.access")
  until(h,'portQA.trial?.time>'+str(t+1)+'&&portQA.trial.game.players[1].bot')
  h.evaluate("portQA.call('ch:pause')")
  until(z,'portQA.trial.paused')
  g=back(1)
  wait_all("portQA.trial?.paused && portQA.online.access && !portQA.trial.game.players[1].bot")
  snapshot='[portQA.trial.time,portQA.trial.pts,portQA.trial.game.players.map(v=>[v.x,v.y,v.z,v.cool,v.bot])]'
  data=[p.evaluate(snapshot) for p in pages]
  assert data[0]==data[1]==data[2],data
  print('Three clients agree after two migrations, including pause, timers, scores, physics and control')
  h.click('[data-act="ch:resume"]')
  until(g,"portQA.trial?.countdown===0&&!portQA.trial.paused")
  before=g.evaluate('portQA.trial.game.players[1].run')
  g.keyboard.down('s');g.wait_for_timeout(680);g.keyboard.up('s')
  until(h,'portQA.trial.game.players[1].run>'+str(before+.1))
  h.evaluate("portQA.call('ch:pause');portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
  wait_all("!portQA.trial&&portQA.game.phase==='ready'&&portQA.game.round===1")
  after=g.evaluate('portQA.game')
  for key in ['p','turn','round','active','tiles','phase','decks','log']:assert original.get(key)==after.get(key),key
  equal()
  gamerev=status(h)['rev']
  for p in [z,g,h]:p.close()
  h=back(0)
  assert status(h)['host'] and status(h)['rev']==gamerev
  print('Empty room re-opened. Same revision',gamerev)
  h.click('#netBar');h.click('#stopRoom');h.click('#confirmClose')
  until(h,'!portQA.online')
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
