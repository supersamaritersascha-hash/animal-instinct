"""Customize a test encounter, replay it and verify campaign isolation."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width":1366,"height":768})
    errors=[]
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(16000)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#openLab")
    p.evaluate("noise=false;musicOn=false;beginRun(recruit(),false,undefined,1);$('accept').click()")
    snapshot=p.evaluate("readSave()")
    key="JSON.stringify([pier.cargo,pier.units,pier.foes])"
    city=p.evaluate(key)
    p.evaluate("openDraft(true)")
    p.click(".starters button")
    p.click("#openLab")
    p.click("#labBack")
    assert p.locator('[data-starter][aria-pressed=true]').count()==1
    p.click("#openLab")
    p.click("#labCrew")
    assert p.locator("#labLoad select").first.input_value()=="8"
    assert [s.input_value() for s in p.locator("#labFoes select").all()[::2]][:3]==["11","12","13"]
    p.click("#labBack")
    p.click("#openLab")
    p.select_option("#labStage","2")
    p.fill("#labCode","7825")
    p.locator("#labLoad select").nth(0).select_option("0")
    p.locator("#labLoad select").nth(1).select_option("6")
    p.locator("#labLoad select").nth(2).select_option("3")
    for item in p.locator("#labPerks [aria-pressed=true]").all():
        item.click()
    for i in [0,3,6,9,12]:
        p.locator("#labPerks button").nth(i).click()
    assert p.locator("#labPerks button:disabled").count()==18
    p.locator("#labFoes select").nth(0).select_option("9")
    p.locator("#labFoes select").nth(1).select_option("8")
    p.click("#labStart")
    p.click("#accept")
    assert p.evaluate("run.code===7825 && people[0].kind===0 && people[0].w===6 && people[0].kit===3 && team[0].perks.length===5")
    assert p.evaluate("people[4].kind===9 && people[4].w===8 && people[8].boss && people.slice(4).every(a=>!a.waiting)")
    layout=p.evaluate(key)
    p.keyboard.press("w")
    p.click("#backup")
    assert p.input_value("#labCode")=="7825"
    p.click("#labBack")
    p.keyboard.press("r")
    p.click("#yes")
    p.click("#accept")
    assert layout==p.evaluate(key)
    assert p.evaluate("endTurn();people.slice(4,8).every(u=>u.ap===2)")
    p.evaluate("phase='done';finishMission(true)")
    p.click("#adjust")
    p.click("#labBack")
    assert p.evaluate("readSave()")==snapshot
    p.click("#loadGame")
    p.click("#accept")
    assert p.evaluate(key)==city
    # New maritime test mode: real UI entry, physical deck, seeded replay.
    p.evaluate("openDraft(true)")
    p.click("#shipLab")
    assert p.input_value("#labArea")=="ship"
    p.fill("#labCode","7825")
    p.click("#labStart")
    p.click("#accept")
    p.wait_for_function("!busy()")
    assert p.evaluate("pier.area==='ship'&&run.lab&&run.code===7825")
    assert p.evaluate("!playableDeck(0,0)&&blocked(0,0)&&props.some(o=>o.skin==='shipHelm')")
    assert p.evaluate("pier.buildings[0].kind==='bridge'&&pier.blocks.length===6")
    assert p.evaluate("people.slice(4).filter(v=>v.kind===17).length===2&&[14,15,16].every(k=>people.some(v=>v.kind===k))")
    assert p.evaluate("rangeFor(people[0],people[0].ap*movePace(people[0])).every(f=>playableDeck(f.x,f.y))")
    for rotation in range(4):
        p.evaluate("rotateView(1)")
        p.wait_for_timeout(150)
        assert not errors,errors
    assert p.evaluate("readSave()")==snapshot
    assert not errors,errors
    print("Editor, alarm, test replay, maritime map and unchanged campaign OK")
    browser.close()
