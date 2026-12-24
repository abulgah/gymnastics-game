"""Measure displayed frame intervals in a foreground Chromium window on the target computer."""
import os, json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=False,executable_path=os.getenv('CHROME'))
    p=b.new_page(viewport={'width':1920,'height':1080})
    p.goto(os.getenv('GAME','http://127.0.0.1:8151')+'/?test')
    p.wait_for_function('!!window.__game',timeout=240000)
    print(json.dumps(p.evaluate("""async()=>{
      const g=window.__game, gl=g.renderer.getContext();
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      const output={device:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown'};
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      async function sample(){
        const times=[];
        let prev=await frame();
        for(let i=0;i<360;i++) {
          if(document.hidden)throw Error('Keep the game visible during profiling');
          const now=await frame();
          if(i>=60)times.push(now-prev);
          prev=now;
        }
        times.sort((a,b)=>a-b);
        return {frames:times.length,medianMs:times[149],p95Ms:times[284],p99Ms:times[296],
          over20ms:times.filter(t=>t>20).length,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};
      }
      await g.to('vault');
      // Leave the live animation loop running. Calling g.go would take over the clock.
      g.robot('tuckfront');
      output.vault=await sample();
      const home=(await import('/shared/career.js')).VENUES[0];
      await g.career.practice(home,'bars');
      g.bars(['shoot','giant','pirouette','tkachev','giant']);
      output.bars=await sample();
      await g.career.practice(home,'floor');
      await g.travel('state');g.use('floor');
      g.tumble([['right','left',{flips:1,shape:'tuck'}]]);
      output.arena=await sample();
      return output;
    }"""),indent=2))
    b.close()
