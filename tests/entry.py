"""Check direct starts, grenade aiming and full recovery between missions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width":1366,"height":768})
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    for stage in [1,2]:
        p.goto(Path("dist/index.html").resolve().as_uri())
        p.select_option("#startMission",str(stage))
        for row in p.locator(".starters").all():
            row.locator("button").first.click()
        p.click("#campaign")
        p.click("#accept")
        assert p.evaluate("run.stage")==stage
        assert p.evaluate("team.every(a=>a.perks.length===2*run.stage+1)")
        if stage==1:
            for k in ["frag","smoke"]:
                p.click("#"+k)
                p.mouse.move(640,380)
                p.wait_for_function("hot && mode")
                assert not p.is_visible("#targetHUD")
            p.evaluate("""cancelAim();people[0].hp=0;people[1].hp=1;phase='done';finishMission(true)""")
            for pick in range(2):
                for row in p.locator(".offerRow").all():
                    row.locator("button").first.click()
                p.click("#travel")
            p.click("#accept")
            assert p.evaluate("people.slice(0,4).every(u=>u.hp===u.maxHp)")
    assert not errors,errors
    print("Direct starts, grenade HUD and recovery OK")
