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
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--auto-accept-this-tab-capture','--use-fake-ui-for-media-stream','--disable-background-timer-throttling'])
 pages=[]
 def page(path,w=1200,h=750):
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  pages.append(p)
  p.set_default_timeout(45000)
  p.on('console',lambda msg:print('console',msg.text[:120]) if msg.type=='error' else None)
  p.on('pageerror',lambda e:print('PAGEERROR',str(e)[:160]))
  p.goto(path,wait_until='domcontentloaded',timeout=80000)
  return p
 try:
  h=page(url+('' if live else '#still'))
  expect(h.locator('[data-act=online]')).to_be_visible(timeout=50000)
  h.wait_for_timeout(900)
  h.screenshot(path='qa/start25.png')
  h.click('[data-act=online]')
  h.click('#newRoom')
  h.click('[data-act=start]')
  expect(h.locator('#hostRoom')).to_be_visible(timeout=25000)
  if not live:
   h.evaluate('portQA.game.active=1;portQA.play()')
  h.click('#hostRoom')
  expect(h.locator('#roomLink')).to_be_visible(timeout=65000)
  link=h.input_value('#roomLink')
  assert re.fullmatch(r'https://llolboll.github.io/port-buri/#join=P[A-F0-9]{12}',link)
  print('Created link')
  h.screenshot(path='qa/room25.png')
  invitation=url+'#'+link.split('#')[1]
  g=page(invitation)
  expect(g.locator('#joinRoom')).to_be_visible(timeout=30000)
  g.screenshot(path='qa/invite25.png')
  g.click('#joinRoom')
  expect(g.locator('footer')).to_contain_text('Игрок 2',timeout=47000)
  print('Guest 2 connected')
  z=page(invitation,1024,680)
  z.click('#joinRoom')
  expect(z.locator('footer')).to_contain_text('Игрок 3',timeout=47000)
  print('Guest 3 connected')
  h.click('#toBoard')
  g.wait_for_timeout(2000)
  g.screenshot(path='qa/guest25.png')
  rect=h.locator('[data-act=roll]').first.bounding_box()
  def roll(client):
   client.mouse.click(600+(rect['x']+rect['width']/2-600)*698/750,(rect['y']+rect['height']/2)*698/750)
   h.wait_for_timeout(1700)
  if not live:
   roll(g)
   assert h.evaluate('portQA.game.phase')=='course'
   print('Guest rolled dice')
   h.evaluate("portQA.runTest(0,true);portQA.call('ch:start');window.received=[];portQA.trial.key=e=>received.push(e.code);portQA.trial.release=e=>received.push('-'+e.code);true")
   g.keyboard.press('w')
   z.keyboard.press('Space')
   h.wait_for_timeout(2000)
   assert set(h.evaluate('received'))=={'Digit8','-Digit8','KeyU','-KeyU'}
   print('Remote keys mapped')
  else:
   actor=h.locator('.crewcell.acting').first.get_attribute('data-act')
   if actor!='profile:1':
    roll(g)
    expect(h.locator('[data-act=roll]')).to_be_visible()
    print('Out-of-turn click blocked')
   if actor=='profile:1': roll(g)
   elif actor=='profile:2':
    z.mouse.click(512+(rect['x']+rect['width']/2-600)*628/750,(rect['y']+rect['height']/2)*628/750)
   else:h.click('[data-act=roll]')
   expect(h.locator('.orders.phase-course')).to_be_visible(timeout=16000)
   print('Roll OK:',actor)
  z.click('#leaveRoom')
  g.click('#leaveRoom')
  expect(h.locator('#netBar')).to_have_text('Сеть · 0/2',timeout=12000)
  if not live:h.evaluate("portQA.call('ch:quit');portQA.call('ch:giveup');portQA.call('ch:finish')")
  if live:expect(h.locator('#netBar')).to_be_visible(timeout=8000)
  if h.locator('#netBar').is_visible():
   h.click('#netBar')
   with h.expect_response('**/rpc/close_room',timeout=15000) as closed:
    h.click('#stopRoom')
   assert closed.value.ok
   g.click('#joinRoom')
   expect(g.locator('#netInfo')).to_contain_text('закрыта',timeout=14000)
   print('Revoked invite blocked')
  print('PASS')
 except Exception:
  for p in pages:
   try:print('Diagnostic',re.sub('[A-F0-9]{4}-[A-F0-9-]+','...',p.locator('#netBox').text_content(timeout=1600))[:270])
   except Exception:pass
  raise
 finally:b.close()
if not live:srv.shutdown()
