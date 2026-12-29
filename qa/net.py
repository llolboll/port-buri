"""Run after node build.mjs --dev, or pass the deployed URL to check the release."""
from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
import sys
import re
live=len(sys.argv)>1
if live:
 url=sys.argv[1]
else:
 srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory="build"))
 Thread(target=srv.serve_forever,daemon=True).start()
 url='http://localhost:%d/PortBuri.html'%srv.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling'])
 pages=[]
 def page(path,w=1200,h=750,ctx=None):
  ctx=ctx or b.new_context(viewport={'width':w,'height':h},device_scale_factor=1)
  p=ctx.new_page()
  pages.append(p)
  p.set_default_timeout(82000)
  p.on('console',lambda msg:print('console',msg.text[:120]) if msg.type=='error' else None)
  p.on('pageerror',lambda e:print('PAGEERROR',str(e)[:160]))
  p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:0,sound:false,music:false}));navigator.mediaDevices.getDisplayMedia=()=>{throw Error('capture forbidden')}")
  p.goto(path,wait_until='domcontentloaded',timeout=80000)
  return p
 try:
  h=page(url)
  expect(h.locator('[data-act=online]')).to_be_visible(timeout=50000)
  h.wait_for_timeout(900)
  if not live:h.screenshot(path='qa/start27.png')
  h.click('[data-act=online]')
  h.click('#newRoom')
  expect(h.locator('#hostRoom')).to_be_visible(timeout=25000)
  h.click('#hostRoom')
  expect(h.locator('#roomLink')).to_be_visible(timeout=65000)
  link=h.input_value('#roomLink')
  assert re.fullmatch(r'https://llolboll.github.io/port-buri/(?:\?v=[0-9.]+)?#join=P[A-F0-9]{12}',link)
  print('Created link')
  if not live:h.screenshot(path='qa/room27.png')
  invitation=url+'#'+link.split('#')[1]
  g=page(invitation)
  expect(g.locator('#joinRoom')).to_be_visible(timeout=30000)

  g.click('#joinRoom')
  expect(g.locator('#readySeat')).to_be_visible(timeout=40000)
  h.click('#readySeat');g.click('#readySeat')
  z=page(invitation,960,640)
  z.click('#joinRoom')
  z.click('#readySeat')
  expect(g.locator('#netBar')).to_contain_text('Игрок 2',timeout=40000)
  expect(z.locator('#netBar')).to_contain_text('Игрок 3',timeout=40000)
  print('Joined 2 and 3')
  expect(h.locator('#netBar')).to_be_visible(timeout=35000)
  if not live:
   g.evaluate('portQA.world.adjust(.3,.4)')
   assert h.evaluate('portQA.world.yaw')!=g.evaluate('portQA.world.yaw')
   print('Camera OK')
  g.wait_for_timeout(500)
  if live:
   # No dev hooks. Use only visible buttons to start a match and change the leader.
   h.click('#netBar');h.click('#arcadeRoom')
   h.select_option('#roomArena','10')
   h.click('#goArena')
   for p in (h,g,z):expect(p.locator('[data-act="ch:start"]')).to_be_visible(timeout=72000)
   expect(g.locator('[data-act="ch:start"]')).to_be_disabled()
   h.click('[data-act="ch:start"]')
   for p in (h,g,z):expect(p.locator('.myCaptain')).to_be_visible(timeout=48000)
   g.keyboard.down('d')
   g.wait_for_timeout(700)
   g.keyboard.up('d')
   old=h.context
   h.close()
   expect(g.locator('[data-act="ch:pause"]')).to_be_enabled(timeout=53000)
   g.click('[data-act="ch:pause"]')
   expect(z.locator('[data-act="ch:resume"]')).to_be_disabled(timeout=43000)
   h=page(invitation,ctx=old)
   expect(h.locator('#joinRoom')).to_contain_text('Вернуться за игрока №1',timeout=65000)
   h.click('#joinRoom')
   expect(h.locator('[data-act="ch:resume"]')).to_be_visible(timeout=62000)
   expect(h.locator('[data-act="ch:resume"]')).to_be_disabled()
   for selector in ('.competitor .pts','#arenaStatus'):
    assert h.locator(selector).all_text_contents()==g.locator(selector).all_text_contents()==z.locator(selector).all_text_contents()
   print('Live arena agreed on return after leader transfer')
   g.click('[data-act="ch:quit"]');g.click('[data-act="ch:giveup"]');g.click('[data-act="ch:finish"]')
   for p in (h,g,z):expect(p.locator('.crewcell.acting')).to_be_visible(timeout=57000)
  actor=h.locator('.crewcell.acting').first.get_attribute('data-act')
  for i,p in enumerate((h,g,z)):
   if i==int(actor[-1]):
    expect(p.locator('.actor.identified')).to_contain_text('Твой ход')
    expect(p.locator('[data-act=roll]')).to_be_enabled()
   else:
    expect(p.locator('.actor.identified')).to_contain_text('Сейчас ходит')
    expect(p.locator('[data-act=roll]')).to_be_disabled()
    p.keyboard.press('Space')
    if not live:assert p.evaluate('portQA.game.phase')=='ready'
  captain=int(actor[-1])
  [h,g,z][captain].screenshot(path='qa/'+('live-turn' if live else 'guest27')+'.png')
  [h,g,z][1 if captain==0 else 0].screenshot(path='qa/'+('live-wait' if live else 'observer27')+'.png')
  print('Only the actor can roll')
  [h,g,z][int(actor[-1])].click('[data-act=roll]')
  for p in (h,g,z):expect(p.locator('.orders.phase-course')).to_be_visible(timeout=35000)
  print('Roll OK')
  if not live:
   assert h.evaluate('portQA.game.dice')==g.evaluate('portQA.game.dice')
   h.evaluate("Object.assign(portQA.game,{phase:'manage',first:1,turn:3,active:0,ap:0,expedition:1});portQA.game.decks.cup=[3];portQA.move({type:'end'})")
   for p in (h,g,z):expect(p.locator('[data-act="ch:start"]')).to_be_visible(timeout=35000)
   h.click('[data-act="ch:start"]')
   expect(g.locator('.arena')).to_be_visible(timeout=9000)
   for _ in range(50):
    if g.evaluate('portQA.trial.time')>0: break
    g.wait_for_timeout(350)
   assert g.evaluate('portQA.trial.time')>0
   before=h.evaluate('portQA.trial.game.players[1].x')
   g.keyboard.down('d')
   g.wait_for_timeout(1200)
   g.keyboard.up('d')
   g.wait_for_timeout(900)
   print('Trials', [p.evaluate('[portQA.trial.mode,portQA.trial.time,portQA.trial.pts,portQA.trial.game.players?.[1]?.x]') for p in (h,g,z)])
   assert all(abs(p.evaluate('portQA.trial.game.players[1].x')-before)>.01 for p in (h,g,z))
   h.evaluate("portQA.call('ch:pause')")
   for p in (g,z):expect(p.locator('[data-act="ch:resume"]')).to_be_visible(timeout=20000)
   states=[p.evaluate('[portQA.trial.time,portQA.trial.pts,portQA.trial.game.players.map(v=>[v.x,v.y])]') for p in (h,g,z)]
   assert states[0]==states[1]==states[2],states
   print('Equal positions, scores, time on all clients at pause')
   h.evaluate("portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
   expect(g.locator('.crewcell.acting')).to_be_visible(timeout=15000)
  expect(h.locator('#netBar')).to_be_visible(timeout=18000)
  h.click('#netBar')
  h.click('#stopRoom')
  h.click('#confirmClose')
  expect(g.locator('[data-act=online]')).to_be_visible(timeout=45000)
  print('PASS')
 except Exception:
  for p in pages:
   try:print('Diagnostic',p.locator('#netBox').text_content(timeout=1400)[:120],p.locator('body').inner_text(timeout=1200)[-150:])
   except Exception:pass
  raise
 finally:b.close()
if not live:srv.shutdown()
