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
  h.evaluate('portQA.create(0,182);portQA.game.first=portQA.game.active=0;portQA.play()')
  h.click('#netBar');h.click('#hostRoom')
  invite=url+'#'+h.input_value('#roomLink').split('#')[1]
  h.click('#toBoard')
  g=new(1,invite);z=new(2,invite)
  wait_all("portQA.online?.roster.every(t=>t==='here')")
  assert status(h)['can'] and not status(g)['can'] and not status(z)['can']
  equal()
  send('roll');send('move:2','.orders ');send('land:bid')
  for amount in [50,55,0,0]:send('bid:'+str(amount))
  print('Roll, route, landing and 4 bids all correctly gated')
  wait_all("portQA.game.phase==='manage'")
  actor('trade','.orders ').click('.orders [data-act="trade"]')
  h.fill('#givecash','5')
  h.click('#layer [data-act="offer"]')
  wait_all("portQA.online.actor===1 && portQA.online.access")
  assert g.locator('#layer [data-act="accept"]').is_enabled()
  assert not h.locator('.orders [data-act="trade"]').is_enabled()
  assert not z.locator('.orders [data-act="trade"]').is_enabled()
  before=g.evaluate('portQA.game.p[1].cash')
  g.click('#layer [data-act="accept"]')
  wait_all('portQA.online.actor===0 && portQA.game.ap===1')
  equal()
  assert g.evaluate('portQA.game.p[1].cash')==before+5
  print('Only partner could confirm trade')
  # Set a deterministic final turn of chapter 1, and run all subsequent real decisions.
  h.evaluate("""Object.assign(portQA.game,{phase:'manage',round:6,first:1,turn:18,active:0,ap:0,expedition:1});
  portQA.game.decks.cup=[12];portQA.move({type:'end'})""")
  wait_all("portQA.trial?.phase==='intro'")
  h.evaluate("portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
  wait_all("portQA.game.phase==='chapter'")
  send('council','#layer ')
  for i in range(3):
   p=actor('projectReveal','#layer ')
   p.click('#layer [data-act="projectReveal"]')
   expect(p.locator('#fundCash')).to_be_enabled()
   p.fill('#fundCash','50')
   p.click('[data-act="invest:'+str(i)+'"]')
   wait_all("portQA.game.fund?.bids.length==="+str(i+1))
  equal()
  send('projectDone','#layer ')
  for i in range(3):
   p=actor('voteReveal','#layer ')
   p.click('#layer [data-act="voteReveal"]')
   p.click('[data-act="vote:0:'+str(i)+'"]')
   wait_all("portQA.game.phase==='ready'||portQA.game.vote?.votes.length==="+str(i+1))
  wait_all("portQA.game.phase==='ready'&&portQA.online.access")
  equal()
  print('Council, 3 project contributions, leader reveal and 3 votes passed')
  # Simulate network loss without pagehide. Do not leave or reload the original tab.
  old=status(h)['epoch']
  contexts[0].set_offline(True)
  until(g,"portQA.online.host && portQA.online.roster[0]==='away'")
  assert status(g)['epoch']>old
  until(h,"!portQA.online.access")
  contexts[0].set_offline(False)
  wait_all("portQA.online?.roster.every(t=>t==='here')&&portQA.online.leader===1 && portQA.online.access")
  equal()
  print('Existing tab rejoined automatically after heartbeat timeout')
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
