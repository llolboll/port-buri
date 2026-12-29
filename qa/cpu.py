"""Run the dev build with WebGL disabled. No network rooms or user profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, args=['--disable-gpu', '--disable-webgl'])
    p = b.new_page(viewport={'width':1366,'height':768})
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,sound:false,music:false}))")
    p.goto(Path('build/PortBuri.html').resolve().as_uri()+'#still', wait_until='domcontentloaded')
    assert p.evaluate("!document.createElement('canvas').getContext('webgl2')")
    assert p.evaluate("document.body.dataset.graphics==='cpu'&&document.body.dataset.ready==='true'")
    p.locator('[data-act=practice]').wait_for()

    def frame(name, shot=False):
        result = p.evaluate("""()=>{
          const q=portQA, w=q.world, r=w.renderer
          q.redraw()
          const start=performance.now()
          q.redraw()
          const time=performance.now()-start
          const colors=new Set()
          for(let i=0;i<r.pixels.length;i+=89)colors.add(r.pixels[i])
          return [colors.size, Math.round(time), w.eyes.active, r.width, r.height]
        }""")
        print(name, result, flush=True)
        assert result[0]>35 and not errors,(name,errors[:3])
        if shot:
            p.screenshot(animations="disabled",path='qa/cpu-'+name+'.png')
        return result

    try:
        frame('home', True)
        for size in (28,36,60):
            p.evaluate('n=>{portQA.create(0,182,n);portQA.redraw()}',size)
            assert p.evaluate('portQA.game.tiles.length')==size
            frame('board' if size==60 else str(size),size==60)
        # Different sets of visible static meshes must invalidate cached depth.
        assert p.evaluate("""()=>{
          const w=portQA.world,r=w.renderer
          w.previewRoute(3);portQA.redraw()
          const shown=w.routes.children.some(q=>r.fixedObjects.includes(q))
          w.previewRoute(0);portQA.redraw()
          return shown&&r.fixedObjects.every(q=>q.parent)
        }""")
        orig = p.evaluate("portQA.game")
        p.keyboard.press('v')
        assert frame('deck',True)[2]
        p.mouse.move(711,414,steps=6)
        assert abs(p.evaluate('portQA.world.eyes.look'))>.1
        p.keyboard.press('r')
        p.keyboard.press('v')
        assert p.evaluate('portQA.game')==orig
        p.set_viewport_size({'width':1001,'height':673})
        p.wait_for_function('portQA.world.width===1001')
        frame('resize')
        assert p.evaluate('Math.abs(portQA.world.renderer.width/portQA.world.renderer.height-1001/673)<.004')
        p.set_viewport_size({'width':1366,'height':768})
        p.wait_for_function('portQA.world.width===1366')
        p.evaluate("portQA.call('home');portQA.redraw();portQA.call('practice');portQA.call('spar:3')")
        for i in range(16):
            p.evaluate("""i=>{
                portQA.call('playTrial:1:'+i)
                const t=portQA.trial
                t.t.seed=48391+i
                portQA.call('ch:start')
                portQA.tick(3.55)
                if(!t.multi||t.captains.length!==3||t.phase!=='live')throw Error('Trial '+i)
            }""",i)
            if i not in (1,2):
                assert not frame('arena-'+str(i),i in (3,4,14))[2]
                p.keyboard.press('v')
                assert frame('eyes-'+str(i),i in (3,4,14))[2]
                p.keyboard.press('v')
            else:
                print('UI trial',i,flush=True)
            p.evaluate("""()=>{
                const t=portQA.trial
                if(t.mode==='action')t.game.players.forEach(p=>{p.bot=true})
                for(let i=0;t.phase==='live'&&i<3600;i++)t.tick(1/30,true)
                if(t.phase==='live')throw Error('Trial did not finish')
                portQA.call('ch:finish');portQA.redraw()
            }""")
            assert not errors,errors[:3]
        print('PASS CPU renderer and 16 shared trials')
    finally:
        b.close()
