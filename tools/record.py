"""Capture real WebGL frames at five simulation steps per sample."""
import os,base64,subprocess,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':640,'height':360})
    page.on('pageerror',lambda error:print(error,flush=True))
    page.goto(os.getenv('GAME','http://127.0.0.1:8151')+'/?test')
    page.wait_for_function('!!window.__game',timeout=300000)
    run=page.evaluate
    run("""async()=>{
      window.g=__game;g.go(0);g.career.c.gear=1;g.career.gear();
      window.work=async id=>{
        await g.career.drill(id);
        const {drillBot}=await import('/shared/drill.js');
        g.floor.script=drillBot(id,{stats:g.floor.mode.stats}).log;
        g.go(.55);
      };
      await work('pushups');
    }""")
    for i in range(96):
        if i==18:run("work('rope')")
        if i==36:run("async()=>{await g.to('vault');g.robot('tuckfront');g.go(2.55)}")
        if i==66:run('g.go(1.5);g.replay();g.go(2.95)')
        data=run("""()=>{g.go(5/60);return g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]}""")
        (Path(folder)/('%03d.jpg'%i)).write_bytes(base64.b64decode(data))
        if i%6==0:print(i,run('i=>i<36?[g.floor.f.phase,g.floor.f.n]:g.phase',i),flush=True)
    b.close()
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','12','-i',folder+'/%03d.jpg',
                    '-c:v','libx264','-crf','26','-pix_fmt','yuv420p','-movflags','+faststart',
                    'docs/studio/session.mp4'],check=True)
