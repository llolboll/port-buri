"""Dev build. Fixed camera, same pixels and quality settings. Records GPU work and exact RGBA checksums."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from statistics import median
import json,sys
label=sys.argv[1] if len(sys.argv)>1 else 'sample'
path=sys.argv[2] if len(sys.argv)>2 else 'build/PortBuri.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1140,'height':692},device_scale_factor=1)
 p.set_default_timeout(120000)
 p.add_init_script("localStorage.setItem('buri.1.options',JSON.stringify({quality:1,sound:false,music:false}))")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(Path(path).resolve().as_uri()+'#still',wait_until='domcontentloaded')
 p.locator('[data-act=practice]').wait_for()
 data={}
 for mode in ['home','ready','yaw','low','full','course','arena']:
  batch=p.evaluate("""async mode=>{
   const w=portQA.world,r=w.renderer,gl=r.getContext()
   const frame=()=>new Promise(res=>requestAnimationFrame(res))
   w.time=0
   if(mode==='ready'){
    if(portQA.pref)portQA.pref.map=36
    portQA.create(0,182)
   }
   if(mode==='yaw')w.adjust(.719,.28)
   if(mode==='low'){w.tilt=-.8;w.adjust(.913,-.5)}
   if(mode==='full'){w.reset(true);w.position();w.project()}
   if(mode==='course'){w.reset(false);portQA.move({type:'roll'});w.position();w.project()}
   if(mode==='arena'){portQA.runTest(10,true);portQA.trial.t.seed=88217;portQA.call('ch:start');portQA.tick(3.2)}
   await frame();await frame()
   const bytes=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
   const read=()=>gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
   w.time=.5;w.draw(0);read()
   const durations=[]
   for(let i=0;i<5;i++){
    const start=performance.now();w.draw(.033);read();durations.push(Math.round(100*(performance.now()-start))/100)
   }
   const hash=await crypto.subtle.digest('SHA-256',bytes)
   const digest=Array.from(new Uint8Array(hash)).map(x=>x.toString(16).padStart(2,'0')).join('')
   return {triangles:r.info.render.triangles,calls:r.info.render.calls,durations,digest,quality:w.hq,resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],n:w.n}
  }""",mode)
  batch['ms']=median(batch['durations'])
  print(mode,batch['triangles'],batch['calls'],batch['ms'],batch['digest'][:10])
  data[mode]=batch
 assert not errors,errors
 Path('qa/render-'+label+'.json').write_text(json.dumps(data))
 b.close()
