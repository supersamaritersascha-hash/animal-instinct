"""Start perks, locked agents, three briefings, checkpoints and legacy saves."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p=browser.new_page(viewport=dict(width=1366,height=768))
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(30000)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector(".starters")
    p.evaluate("noise=false;musicOn=false")
    assert p.locator("[data-starter]").count()==12 and p.is_disabled("#campaign")
    p.click(".starters button")
    p.click(".keep")
    first=p.locator("article").first.inner_text()
    p.click("#roll")
    assert first==p.locator("article").first.inner_text()
    for i in range(1,4):
        p.locator(".starters").nth(i).locator("button").nth(i%3).click()
    picks=p.evaluate("Array.from(document.querySelectorAll('[data-starter][aria-pressed=true]'),b=>+b.dataset.starter)")
    if os.getenv("SHOTS"):p.screenshot(path="/tmp/draft54.jpg")
    p.select_option("#startMission","0")  # Classic three-operation route
    p.click("#campaign")
    for stage in range(3):
        p.wait_for_selector("#comms")
        p.wait_for_function("document.querySelector('.caller img').naturalWidth>0")
        assert p.evaluate("run.stage")==stage
        assert p.evaluate("team.map(a=>a.perks[0])")==picks
        assert p.evaluate("team.every((a,i)=>a.perks.length===2*run.stage+1&&new Set(a.perks).size===a.perks.length&&people[i].maxHp===a.hp+(bonuses(a).hp||0))")
        p.wait_for_function("document.querySelector('#chat p').textContent.length>2")
        p.click("#fast")
        assert p.locator("#chat p").count()==p.evaluate("legacyBrief(run.stage,pier.area).length")
        if os.getenv("SHOTS") and not stage:p.screenshot(path="/tmp/call54.jpg")
        p.click("#accept")
        p.wait_for_function("!dlg.open")
        if not stage:
            p.reload()
            p.click("#loadGame")
            p.click("#accept")
            assert p.evaluate("team.map(a=>a.perks[0])")==picks
        if stage<2:
            p.evaluate("phase='done';finishMission(true)")
            for pick in range(2):
                for row in p.locator(".offerRow").all():
                    row.locator("button").first.click()
                p.click("#travel")
    p.evaluate("let old=JSON.parse(readSave());old.format=1;old.squad.forEach((a,i)=>a.kind=i);old.squad.forEach(a=>a.perks=[branchIds(poolFor(a)[0])[0],3*(a.w+8)]);resumeGame(JSON.stringify(old))")
    assert p.evaluate("run.format===3&&team.every(a=>a.perks.length===5&&a.perks[0]===branchIds(poolFor(a)[0])[0]&&a.perks[1]===3*(a.w+8))")
    assert not errors,errors
    browser.close()
    print("Briefings, recruitment, save and legacy load OK")
