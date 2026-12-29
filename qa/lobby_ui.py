"""Three browser contexts, public RPC, Realtime and real game controls. No screen sharing."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import sys,time,re
args=sys.argv[1:]
storm='--storm' in args
arcade='--cup' in args
two='--two' in args
live=next((x for x in args if x.startswith(('https://','file:'))),None)
if live:url=live
else:
 srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory="build"))
 Thread(target=srv.serve_forever,daemon=True).start()
 url='http://localhost:%d/PortBuri.html'%srv.server_port
slug=('tempest' if storm else 'cup' if arcade else 'board')+('2' if two else '3')
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=(['--disable-webgl','--disable-gpu'] if storm else ['--enable-unsafe-swiftshader'])+['--disable-features=CalculateNativeWinOcclusion','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'])
 errors=[];tabs=[]
 def new(i,link=url):
  ctx=b.new_context(viewport=[dict(width=1366,height=768),dict(width=1090,height=688),dict(width=960,height=605)][i])
  p=ctx.new_page()
  tabs.append(p)
  p.set_default_timeout(39000)
  p.on('pageerror',lambda e: errors.append([i,str(e)[:250]]))
  p.on('console',lambda msg:print('Warning',i,msg.text[:150]) if msg.type in ['error','warning'] and not 'WebGL' in msg.text else None)
  p.add_init_script("""localStorage.setItem('buri.1.options',JSON.stringify({quality:0,botPace:2,motion:0,music:false,sound:false}));
   navigator.mediaDevices.getDisplayMedia=()=>{throw Error('capture forbidden')}
   if(window.WebGL2RenderingContext)for(const name of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'])WebGL2RenderingContext.prototype[name]=()=>{};""")
  p.goto(link,wait_until='domcontentloaded',timeout=88000)
  if link==url:p.click('[data-act=online]')
  return p
 def choose(p,i,s,n):
  p.click(f'[data-skin="{i}"]');p.click(f'[data-sail="{s}"]');p.fill('#pirateNick',n)
 def go(p,action,selector):
  start=time.monotonic();p.click(action);p.wait_for_selector(selector)
  print(action,'->',selector,round((time.monotonic()-start)*1000),'ms')
 def ready(n):
  for p in tabs:expect(p.locator('#numReady')).to_contain_text('Готовы '+str(n),timeout=28000)
 def snap(p,name):
  p.screenshot(animations="disabled",path='qa/'+name+'-'+slug+'.png')
 def check_saved():
  for p in tabs:
   assert p.evaluate("!localStorage.getItem('buri.1.slot0')")
 h=None
 try:
  h=new(0);choose(h,2,1,'Вован');h.click('#newRoom')
  if arcade:
   h.click('#scenario button[value="1"]')
   h.select_option('#initialArena','13')
   h.click('#playlist button[value="3"]')
  else:
   h.click('#campaign button[value="1"]')
   if storm:
    h.click('#waters button[value="1"]');h.click('#islands button[value="60"]')
    snap(h,'settings')
   else:h.click('#islands button[value="36"]')
  if two:
   h.click('#partySize button[value="2"]')
   h.click('#botSkill button[value="2"]')
  go(h,'#hostRoom','#roomLink')
  link=h.input_value('#roomLink')
  code=h.inner_text('#roomCode')
  assert re.fullmatch('[0-9A-Z]{5}-[0-9A-Z]{5}',code)
  invitation=url+'#'+link.split('#')[1]
  assert '#join=P' in link and 'key' not in link
  if storm:expect(h.locator('.launchTitle')).to_contain_text('Бурные воды')
  h.click('#readySeat');ready(1)
  snap(h,'lobby-wait')
  g=new(1);choose(g,3,2,'Мята')
  g.click('#enterCode')
  g.fill('#roomInput',code.lower().replace('-',' '))
  seat='1' if two else '2'
  g.click('[data-place="'+seat+'"]')
  snap(g,'lobby-join')
  go(g,'#joinRoom','#readySeat')
  expect(h.locator('#crewList')).to_contain_text('Мята',timeout=17000)
  if not two:
   g.click('#readySeat');ready(2)
   g.click('#editCrew');g.wait_for_selector('#saveCrew')
   expect(h.locator('#numReady')).to_contain_text('Готовы 1',timeout=15000)
   choose(g,5,3,'Морок');g.click('#saveCrew');ready(1)
   g.click('#readySeat');ready(2)
   z=new(2,invitation);choose(z,1,2,'Рина')
   go(z,'#joinRoom','#readySeat')
   expect(h.locator('#crewList')).to_contain_text('Рина',timeout=15000)
   ready(2)
   snap(z,'lobby-compact')
  snap(h,'lobby-ready')
  for p in tabs:
   print('size',p.viewport_size['width'],p.locator('#netBox').evaluate('(b)=>[b.scrollHeight-b.clientHeight,b.scrollWidth-b.clientWidth]'))
   if not live:assert p.evaluate('!portQA.game&&!portQA.trial')
  check_saved()
  t=time.monotonic();tabs[-1].click('#readySeat')
  for p in tabs:
   p.wait_for_selector('.testintro,.arena' if arcade else '#netBar')
  print('All launched in',round(1000*(time.monotonic()-t)),'ms')
  check_saved()
  if not live:
   data=[p.evaluate('portQA.game') for p in tabs]
   for state in data:state.pop('time',None)
   assert all(a==data[0] for a in data)
   game=data[0]
   assert [p['name'] for p in game['p']]==(['Вован','Мята','Бот Брасс'] if two else ['Вован','Рина','Морок'])
   assert [p['skin'] for p in game['p']]==([2,3,4] if two else [2,1,5])
   assert [p['sail'] for p in game['p']]==([1,2,2] if two else [1,2,3])
   assert [p.evaluate('portQA.online.seat') for p in tabs]==([0,1] if two else [0,2,1])
   if not arcade:
    assert game['mode']==1 and len(game['tiles'])==(60 if storm else 36)
    assert sum(p.evaluate('Number(portQA.online.can)') for p in tabs)==1 or two and game['active']==2
  if storm and not two:
   def in_sync(phase):
    for p in tabs:p.wait_for_selector('.phase-'+phase)
    if not live:
     boards=[p.evaluate('portQA.game') for p in tabs]
     for game in boards:game.pop('time',None)
     assert all(x==boards[0] for x in boards)
   in_sync('ready')
   captain=next(p for p in tabs if p.locator('[data-act=roll]').is_enabled())
   captain.click('[data-act=roll]')
   in_sync('course')
   captain.locator('.route.unsafe').last.click()
   in_sync('danger')
   for p in tabs:
    expect(p.locator('.threatHeadline')).to_contain_text('Торнадо')
    assert p.locator('.riskAction').is_enabled()==(p==captain)
   print('Storm synced. Only captain can choose.')
   viewer=next(p for p in tabs if p!=captain and p!=h)
   viewer.reload(wait_until='domcontentloaded')
   viewer.wait_for_selector('#joinRoom,.phase-danger')
   if viewer.locator('#joinRoom').is_visible():viewer.click('#joinRoom')
   in_sync('danger')
   expect(viewer.locator('.riskAction')).to_be_disabled()
   snap(captain,'event-online')
   captain.click('.riskAction')
   in_sync('land')
   results=[p.inner_text('.dangerResult') for p in tabs]
   assert len(set(results))==1,results
   print('PASS reconnect and event outcome',results[0])
  if arcade:
   snap(h,'cup-intro')
   for p in tabs:p.wait_for_selector('.arena.action')
   print('automatic arena start')
   if not live:
    for p in tabs:
     for _ in range(110):
      if p.evaluate('portQA.trial?.countdown<=0'):break
      p.wait_for_timeout(120)
     assert p.evaluate('portQA.trial?.countdown<=0')
     assert p.evaluate('portQA.trial.t.type===13&&portQA.game.series.total===3')
    g.keyboard.down('d');g.wait_for_timeout(240);g.keyboard.up('d')
    h.wait_for_timeout(500)
   if '--full' in args:
    for turn in range(3):
     for p in tabs:p.wait_for_selector('[data-act="ch:finish"]',timeout=128000)
     if not live:
      results=[p.evaluate('portQA.trial.pts') for p in tabs]
      assert all(r==results[0] for r in results)
      print('Scores',turn+1,results[0])
     snap(h,'cup-scores'+str(turn))
     h.click('[data-act="ch:finish"]')
     for p in tabs:p.wait_for_selector('[data-act="ch:finish"]',state='detached')
   else:
    h.click('[data-act="ch:pause"]')
    h.click('[data-act="ch:quit"]');h.click('[data-act="ch:giveup"]')
    h.click('[data-act="ch:finish"]')
   for p in tabs:p.wait_for_selector('#netBar')
  check_saved()
  h.click('#netBar');h.click('#stopRoom');h.click('#confirmClose')
  for p in tabs:
   p.wait_for_selector('[data-act=online]')
   p.wait_for_selector('#netBox[open]',state='detached')
  assert not errors,errors
  print('PASS',slug,'live' if live else 'dev')
 except Exception:
  print('Errors',errors)
  for i,p in enumerate(tabs):
   try:
    print(i,p.locator('#netBox').inner_text(timeout=1200)[:120])
    snap(p,'failure'+str(i))
   except Exception:pass
  if h:
   try:
    if h.locator('.arena').is_visible():
     h.click('[data-act="ch:pause"]',timeout=2000)
     h.click('[data-act="ch:quit"]',timeout=2000)
     h.click('[data-act="ch:giveup"]',timeout=2000)
     h.click('[data-act="ch:finish"]',timeout=2000)
     h.wait_for_selector('#netBar',timeout=5000)
    if h.locator('#netBar').is_visible() and not h.locator('#netBox').is_visible():h.click('#netBar')
    if h.locator('#stopRoom').is_visible():h.click('#stopRoom');h.click('#confirmClose');h.wait_for_timeout(1300)
   except Exception:pass
  raise
 finally:
  b.close()
  if not live:srv.shutdown()
