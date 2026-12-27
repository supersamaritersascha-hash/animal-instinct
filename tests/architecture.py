"""Pointer tests for stacked tiles, a roof ascent and the Neon Alley objective.
The isolated click test removes guards. campaign.py tests intact squads and AI.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width":1280,"height":800})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    p.evaluate("""noise=false;musicOn=false;beginRun(recruit(),true);$('accept').click();
    run.stage=1;deploy(team,false,true);
    for(const v of people.slice(1)){v.hp=0;v.down=1;v.waiting=false;v.ap=0;}
    Object.assign(people[0],{x:23,y:11,ap:12});cards();
    window.atCell=f=>{const [a,b]=pos(f);return [ox+a*sc*mag,oy+b*sc*mag]};true;
    """)
    def move(x,y,deck=False):
        target=dict(x=x,y=y,deck=deck)
        coords=p.evaluate("f=>{focusAgent(f);return atCell(f)}",target)
        assert p.evaluate("f=>sameTile(f,point(...atCell(f)))",target),target
        p.mouse.click(*coords)
        p.wait_for_function("f=>!motion&&sameTile(people[0],f)",arg=target,timeout=16000)
    move(21,11,True)
    assert p.evaluate("heightAt(people[0])===92")
    for angle in range(4):
        p.keyboard.press("d")
        assert p.evaluate("sameTile(point(...atCell({...consoleTile,deck:true})),{...consoleTile,deck:true})")
        p.keyboard.press("h")
        assert p.evaluate("sameTile(point(...atCell(consoleTile)),consoleTile)")
        p.keyboard.press("h")
    p.keyboard.press("h")
    move(23,11)
    p.evaluate("Object.assign(people[0],{x:15,y:11});cards()")
    move(16,9)
    assert p.evaluate("pier.buildings[4].walls.some(w=>w.open)&&interactable(people[0])===consoleTile")
    p.keyboard.press("x")
    assert p.evaluate("hacked")
    move(19,16)
    p.wait_for_selector("#van")
    assert p.evaluate("run.van&&run.stage===1")
    assert not errors,errors
    print("All views: ladder, roof, street entrance, terminal, escape and van OK")
    browser.close()
