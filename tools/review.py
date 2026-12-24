"""Run with the npm server up, Python Playwright and Chromium installed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path(os.getenv('CAPTURES','docs/studio'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':960,'height':540})
    errors=[]
    page.on('pageerror',lambda error:(print(error,flush=True),errors.append(str(error))))
    page.on('console',lambda msg:print(msg.text[:260],flush=True) if msg.type=='error' else None)
    page.goto(os.getenv('GAME','http://127.0.0.1:8151')+'/?test')
    page.wait_for_function('!!window.__game',timeout=240000)
    run=page.evaluate
    run("""async()=>{
      window.g=__game; g.go(0);
      window.home=(await import('/shared/career.js')).VENUES[0];
      await g.to("vault");g.go(.5);g.book.career.gear=1;g.career.gear();
      document.getElementById('do').hidden=true;
    }""")
    def capture(name, action):
        run(action)
        page.screenshot(path=out/(name+'.jpg'),quality=92,timeout=180000)
        print(name,flush=True)
    capture('strength','g.aim([-26.7,1.32,4.8],[-28.85,.78,7.95],38)')
    capture('floor','g.aim([8,1.65,-3],[3,2,-14],49)')
    capture('mirror','g.aim([-26,1.55,11.8],[-29.8,1.25,10.9],44)')
    run("async()=>{await g.to('vault');g.robot('tuckfront')}")
    capture('approach','g.go(3.1)')
    capture('vault','g.go(1)')
    capture('replay','g.go(1.8);g.replay();g.go(4.1)')
    run("""async()=>{
      await g.career.practice(home,'bars');
      g.bars(['shoot','giant','pirouette','tkachev','giant',{off:{flips:2,shape:'tuck'}}]);
      const player=g.floor, draw=player.draw;
      window.errors=[];
      player.draw=function(o,dt){
        draw.call(this,o,dt);
        if(!o.pin)return;
        const [x,y,a]=o.pin,d=this.flex[o.bar];
        for(const s of 'LR'){
          const p=this.girl.palm(s);
          errors.push(1000*Math.hypot(p.x-x-Math.sin(a)*d,p.y-.222-y+Math.cos(a)*d));
        }
      };
    }""")
    capture('bars','g.go(.8)')
    capture('swing','g.go(3)')
    assert run('errors.length>100 && errors.every(Number.isFinite)')
    print('Palm error in mm',run("""()=>{errors.sort((a,b)=>a-b);
      return [errors.length,errors[Math.floor(.95*errors.length)],Math.max(...errors)]}"""),flush=True)
    run("async()=>{g.career.c.strength=5000;await g.career.practice(home,'floor');g.tumble([['right','left',{flips:1,shape:'tuck'}]])}")
    capture('pass',"g.until(f=>f.phase==='air',8);g.go(.25)")
    capture('recovery',"g.until(f=>f.phase==='settle',4);g.go(.2)")
    print('recovery phase',run('g.floor.f.phase'),flush=True)
    run("async()=>{await g.walk('train');g.go(.4)}")
    page.keyboard.down('w')
    capture('walk','g.go(.38)')
    page.keyboard.up('w')
    print('hub movement',run('[g.hub.w.speed,g.hub.w.x,g.hub.w.z]'),flush=True)
    for event in ['pushups','rope','hollow']:
        run("""async id=>{
           await g.career.drill(id);
           const {drillBot}=await import('/shared/drill.js');
           g.floor.script=drillBot(id,{stats:g.floor.mode.stats}).log;
        }""",event)
        capture(event,'g.go(1.55)')
        print(event,run('[g.floor.f.phase,g.floor.f.n]'),flush=True)
    run("async()=>{await g.career.practice(home,'floor');await g.travel('state');g.use('floor');g.go(.2)}")
    capture('stands','g.aim([9,1.7,-5],[3,2,-13],47)')
    assert not errors, errors
    b.close()
