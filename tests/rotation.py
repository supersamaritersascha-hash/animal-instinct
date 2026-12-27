"""Browser smoke test for camera rotation. Run after npm test."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--no-sandbox","--disable-dev-shm-usage"])
    p=browser.new_page(viewport={"width":1366,"height":768})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.click("#classic")
    p.wait_for_selector(".agent")
    p.evaluate("noise=false;musicOn=false;home();window.start=JSON.stringify(people.map(({x,y,hp,ap})=>[x,y,hp,ap]));window.firstProp=props[0];window.removed=props.find(o=>o.t===3);props=props.filter(o=>o!==removed);window.count=props.length;window.anchor=groundWorld(-panX/(mag*sc),-panY/(mag*sc))")
    for quarter in [1,2,3,0]:
        p.keyboard.press("d")
        assert p.inner_text("#angle")==str(quarter*90)+"°"
        assert p.evaluate("""viewTurn===%d && JSON.stringify(people.map(({x,y,hp,ap})=>[x,y,hp,ap]))===start && props.length===count && props[0]===firstProp && !props.includes(removed) && Math.abs(groundWorld(-panX/(mag*sc),-panY/(mag*sc)).x-anchor.x)<.001"""%quarter)
        assert p.evaluate("""(()=>{
            for(let x=0;x<size;x++)for(let y=0;y<size;y++){
              const [a,b]=groundPos({x,y}), f=groundWorld(a,b);
              if(Math.abs(x-f.x)>1e-6||Math.abs(y-f.y)>1e-6)return false;
            }
            return props.every(o=>o.a===groundPos({x:o.x+(o.w-1)/2,y:o.y+(o.d-1)/2})[0])
        })()""")
        # Ground-only picking: exclude overlapping figures/objects.
        assert p.evaluate("""(()=>{
            groundView=true;
            let good=0;
            for(let x=0;x<size;x++)for(let y=0;y<size;y++){
                if(blocked(x,y)||high({x,y}))continue;
                const [a,b]=pos({x,y});
                const f=point(ox+a*sc*mag,oy+b*sc*mag);
                if(f?.x===x && f?.y===y)good++;
            }
            groundView=false;
            return good>40;
        })()""")
        p.wait_for_timeout(120)
        if os.getenv("ROTATION_SCREENSHOTS"): p.screenshot(path="/tmp/rotation-%s.png"%quarter)
    p.click("#rotLeft")
    assert p.inner_text("#angle")=="270°"
    p.click("#rotRight")
    assert p.inner_text("#angle")=="0°"
    # Real pointer input after rotation, not just direct calls to the rules.
    p.keyboard.press("d")
    candidate=p.evaluate("""(()=>{
      for(const f of reach){
        if(high(f))continue;
        const [a,b]=pos(f),x=ox+a*sc*mag,y=oy+b*sc*mag;
        const target=point(x,y);
        if(target?.x===f.x&&target?.y===f.y&&target.i==null&&x>200&&x<W-200&&y>170&&y<H-155)return {x,y,tx:f.x,ty:f.y};
      }
    })()""")
    assert candidate
    p.mouse.click(candidate["x"],candidate["y"])
    p.wait_for_function("!motion")
    assert p.evaluate("([x,y])=>people[selected].x===x&&people[selected].y===y",[candidate["tx"],candidate["ty"]])
    # Check all campaign maps.
    p.evaluate("beginRun(recruit(),true);$('accept').click()")
    for stage in range(3):
        if stage: p.evaluate(f"run.stage={stage};deploy(team,false,true)")
        p.keyboard.press("d")
        assert p.evaluate("people.every(u=>Number.isFinite(pos(u)[0]))")
        assert p.evaluate("props.every(o=>Number.isFinite(o.z))")
        p.wait_for_timeout(100)
    assert not errors,errors
    browser.close()
    print("Rotation: four angles, ground picking, unchanged combat state, all three campaign maps OK")
