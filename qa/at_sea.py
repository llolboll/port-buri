"""Production build, with real WebGL, every step driven through the public UI."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
url=sys.argv[1] if len(sys.argv)>1 else Path('build/PortBuri.html').resolve().as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 light='--light' in sys.argv
 p=b.new_page(viewport={'width':1100 if light else 1366,'height':665 if light else 768})
 p.set_default_timeout(75000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:170]) if m.type=='error' and 'favicon' not in m.text and 'Failed to load resource' not in m.text else None)
 p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:"+('0' if light else '1')+",motion:1,music:false,sound:false}))")
 def click(a):
  p.locator('[data-act="'+a+'"]:visible:not([inert] *)').first.click()
 try:
  p.goto(url,wait_until='domcontentloaded',timeout=85000)
  print('Production version',p.locator('.version').inner_text())
  assert p.evaluate("!window.portQA")
  click('new');click('start')
  expect(p.locator('.haven')).to_have_count(60)
  p.click('.povToggle')
  expect(p.locator('.povToggle')).to_have_attribute('aria-pressed','true')
  expect(p.locator('.povMouse')).to_have_attribute('aria-pressed','true',timeout=16000)
  p.mouse.move(452,470,steps=4)
  p.keyboard.press('r')
  if not light:p.screenshot(path='qa/helm-live.png')
  click('roll')
  p.locator('.orders [data-route]').first.click()
  if not light:expect(p.locator('body.busy')).to_be_visible(timeout=14000)
  if not light:p.screenshot(path='qa/sea-live.png')
  expect(p.locator('.orders [data-act^="land:"]').first).to_be_visible(timeout=45000)
  p.keyboard.press('v')
  expect(p.locator('.povToggle')).to_have_attribute('aria-pressed','false')
  expect(p.locator('#maplabels')).to_be_visible()
  click('atlas')
  expect(p.locator('.mapPin')).to_have_count(60)
  p.select_option('#portSearch','55')
  p.click('.gridButtons [data-act="locate:55"]')
  p.keyboard.press('Escape')
  expect(p.locator('[data-act="saves"]').first).to_be_visible(timeout=45000)
  p.reload(wait_until='domcontentloaded')
  click('continue')
  expect(p.locator('.orders [data-act^="land:"]').first).to_be_visible(timeout=45000)
  assert not errors,errors[:4]
  print('PASS. Deck, mouse, voyage, landing, V, navigation, pause, autosave and reload.')
 except Exception:
  print('Errors',errors[:4],p.evaluate('document.body.innerText.slice(-390)'))
  if not light:p.screenshot(path='qa/sea-error.png')
  raise
 finally:b.close()
