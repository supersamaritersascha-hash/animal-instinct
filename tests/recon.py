"""Verify fog input, hidden actors, camera and the drone in the offline build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(20000)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    p.evaluate("""noise=false;musicOn=false;
        const roster=recruit(); roster[0].kit=4;
        for(const a of roster){a.w=3;a.perks=[]}
        beginRun(roster,true);$('accept').click();run.code=674;
    """)
    for stage in [2, 1, 0]:
        p.evaluate("s=>{run.stage=s;deploy(team,false,true);home()}", stage)
        assert p.evaluate("recon && contacts().length < living(false).length")
        p.keyboard.press("v")
        assert p.evaluate("sightGuide && $('sight').classList.contains('on')")
        old = p.evaluate("[...recon.visible]")
        p.keyboard.press("d")
        p.keyboard.press("h")
        assert old == p.evaluate("[...recon.visible]")
        p.keyboard.press("h")
        p.keyboard.press("a")
        assert p.evaluate("""()=>{
          const hidden=living(false).find(v=>!exposed(v)),[a,b]=pos(hidden);
          focusAgent(hidden);
          return panX===0&&panY===0&&point(ox+a*sc*mag,oy+(b-25)*sc*mag)!==hidden;
        }""")
        if stage == 2:
            p.keyboard.press("z")
            assert p.evaluate("panX===0 && panY===0 && !exposed(people[8])")
    p.keyboard.press("q")
    xy = p.evaluate("""()=>{
      const u=people[0];
      for(let x=0;x<size;x++)for(let y=0;y<size;y++){
        const f={x,y},[a,b]=pos(f),px=ox+a*mag*sc,py=oy+b*mag*sc;
        if(py<128||py>535||discovered(f)||kitPlan(u,f).error)continue;
        const dest=point(px,py);
        if(dest&&dest.i==null&&sameTile(f,dest)&&living(false).some(v=>!exposed(v)&&dist(v,f)<=3))return [px,py];
      }
    }""")
    assert xy, "expected a suitable scan location"
    count = p.evaluate("contacts().length")
    p.mouse.click(*xy)
    p.wait_for_function("aimTile && mode==='kit'")
    assert not p.is_visible("#targetHUD")
    p.keyboard.press("Space")
    p.wait_for_function("!motion && recon.scans.length===1")
    assert p.evaluate("contacts().length") > count
    assert p.evaluate("people[0].uses===1 && people[0].ap===2")
    p.evaluate("startTurn()")
    p.wait_for_function("!recon.scans.length")
    p.wait_for_timeout(300)
    assert p.evaluate("contacts().length") == count
    assert not errors, errors
    print("Three deployments, camera, contact filtering, field scan and expiry OK")
    browser.close()
