"""Inspect a live contact, cancel, test the touch profile and render warnings."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p=browser.new_page(viewport={"width":1366,"height":768},has_touch=True)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(30000)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    p.evaluate("""noise=false;musicOn=false;beginRun(recruit(),true);$('accept').click();
    run.code=674;deploy(team,false,true);
    window.testFoe=contacts()[0];testFoe.kind=5;testFoe.w=1;names[testFoe.i]="Wespe 1";
    testFoe.sting={id:0,due:2};focusAgent(testFoe);
    window.coords=()=>{const [x,y]=pos(testFoe);return [ox+x*mag*sc,oy+(y-28)*mag*sc]};
    """)
    p.mouse.click(*p.evaluate("coords()"),button="right")
    p.wait_for_selector("#dossier")
    assert "Giftstachel" in p.inner_text("#dossier")
    assert p.evaluate("!marked&&!motion&&selected===0")
    if os.getenv("SHOTS"):p.screenshot(path="/tmp/dossier.jpg")
    p.keyboard.press("Escape")
    p.wait_for_function("!dlg.open")
    p.keyboard.press("i")
    p.wait_for_selector("#dossier")
    p.click("#dossier button")
    p.evaluate("""const [x,y]=coords();V.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,isPrimary:true,pointerType:'touch',pointerId:1}));""")
    p.wait_for_selector("#dossier")
    p.click("#dossier button")
    p.evaluate("""focusAgent(people[0]);webs=webTiles(people[0]).map(f=>({...f,expires:turn+2}));cards()""")
    p.wait_for_timeout(250)
    if os.getenv("SHOTS"):p.screenshot(path="/tmp/net.jpg")
    assert p.evaluate("!marked&&!drag&&!motion&&incomingSting(people[0])")
    p.evaluate("inspectGuard(living(false).find(v=>!exposed(v)))")
    assert not p.is_visible("#dossier")
    assert p.evaluate("""()=>{
      delete testFoe.sting;
      for(let kind=4;kind<=14;kind++){
        testFoe.kind=kind===14?10:kind;testFoe.boss=kind===14;
        inspectGuard(testFoe);
        const info=document.querySelector('#dossier')?.textContent;
        if(!dlg.open||!info.includes(testFoe.boss?'Reflexsprung':doctrines[kind-4].skill))return false;
        dlg.close();
      }
      testFoe.boss=false;testFoe.kind=5;
      return true;
    }""")
    assert not errors,errors
    browser.close()
    print("Inspect, cancel, touch, fog and telegraph OK")
