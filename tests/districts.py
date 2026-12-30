"""Offline campaign smoke test. Run after node build.js."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("review")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width": 1366, "height": 768}, reduced_motion="reduce")
    errors = []

    def fail(e):
        errors.append(str(e))
        print(e.stack)

    def shot(name):
        p.wait_for_timeout(300)
        p.screenshot(path=str(out / (name + ".jpg")), quality=91)
        assert not errors, errors[:2]

    p.on("pageerror", fail)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    assert p.locator("[data-starter]").count() == 12
    shot("draft")
    for group in p.locator(".starters").all():
        group.locator("button").first.click()
    p.locator(".starters button").first.hover()
    shot("choice")
    p.select_option("#area", "park")
    p.fill("#mapCode", "481902")
    p.click("#campaign")
    p.click("#accept")
    p.wait_for_function("!busy()")
    p.wait_for_selector("#power")
    assert p.evaluate("pier.area==='park'&&run.code===481902&&!!readSave()")
    assert p.evaluate("Promise.all(sampleCache).then(a=>a.length===22&&a.every(Boolean))")
    shot("park")
    p.wait_for_function("!busy()")
    p.keyboard.press("t")
    assert p.evaluate("mode==='power'")
    p.keyboard.press("Escape")
    assert p.evaluate("!mode")
    p.evaluate("window.before=JSON.stringify(pier.cargo);resumeGame(readSave())")
    p.click("#accept")
    assert p.evaluate("window.before===JSON.stringify(pier.cargo)")
    p.wait_for_function("!busy()")
    for stage, area in [(0,"dock"), (0,"hall"), (1,"neon"), (2,"glass")]:
        print("Area", area)
        p.evaluate("""([s,a])=>beginRun(team,false,team.map(u=>182+u.kind),s,
            s?'dock':a,207711)""", [stage,area])
        p.click("#accept")
        p.wait_for_function("!busy()")
        assert p.evaluate("run.stage") == stage
        p.evaluate("home()")
        shot(area)
        p.evaluate("rotateView(1)")
        shot(area+"-90")
        p.evaluate("rotateView(-1)")
    # Render powers in a controlled encounter so every species is exercised.
    for k in range(10):
        p.evaluate("""k=>{
          deploy(null);
          team=[...species.slice(0,4)];
          props=[];roofs.clear();rooms.clear();boundaries.clear();
          people.forEach((v,i)=>Object.assign(v,{x:10,y:i,hp:10,maxHp:10,waiting:false}));
          const a=people[0],b=people[4];
          Object.assign(a,{kind:k,x:3,y:6,mods:bonuses({perks:[182+k]})});
          Object.assign(b,{kind:4,x:5,y:6});
          cards();focusAgent(a);
          $("power").click();
          if(mode!=="power")throw Error("Fähigkeit nicht bereit");
          const f=[2,7,9].includes(k)?a:[1,3,8].includes(k)?b:{x:4,y:6};
          command(f);if(!motion)command(f);
          if(!motion?.power)throw Error("Fähigkeit fehlt "+k);
        }""",k)
        if k in [0,4,5]:
            p.wait_for_function("motion?.fired")
            p.screenshot(path=str(out / ("power"+str(k)+".jpg")))
        p.wait_for_function("!motion")
        assert p.evaluate("people[0].spent&&people[0].ap===1&&$('power').disabled")
        assert not errors, errors[:2]
    for w in [0,1,6,9]:
        p.evaluate("""w=>{
          deploy(null);
          loadout[0]=[w,1];reset();
          Object.assign(people[4],{x:3,y:6,hp:30});
          perform({...plan(people[0],people[4]),chance:100})
        }""",w)
        p.wait_for_function("!motion")
        assert not errors, errors[:2]
    for kind in ["frag","smoke"]:
        p.evaluate("""kind=>{
          deploy(null);
          mode=kind;
          const f={x:3,y:6};command(f);command(f);
          if(motion?.grenade!==kind)throw Error("Granate fehlt");
        }""",kind)
        p.wait_for_function("!motion")
        shot(kind)
    assert not errors
    browser.close()
