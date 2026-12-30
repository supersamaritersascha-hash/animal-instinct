"""Simulate outcomes, play the HQ interactions, verify new combatants and persistence."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out = Path("review")
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p=browser.new_page(viewport={"width":1366,"height":768}, reduced_motion="reduce")
    errors=[]
    def error(e):
        print(e.stack)
        errors.append(str(e))
    p.on("pageerror",error)
    p.set_default_timeout(12000)
    ev=p.evaluate
    def capture(name):
        p.wait_for_timeout(240)
        p.screenshot(path=str(out / (name+".jpg")),quality=90)
        assert not errors,errors[:2]
    def promote_all():
        p.click('[data-tab="team"]')
        for _ in range(10):
            if not ev("!!pendingAgent(run.op)"): return
            p.locator("[data-ability]").first.click()
        raise AssertionError("Rank choices incomplete")
    def recruit_one():
        p.click('[data-tab="market"]')
        p.locator("[data-ability]").first.click()
        p.click("#hqSign")
    def accept():
        p.click("#accept")
        p.wait_for_function("!busy()")
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    ev("musicOn=false;noise=false")
    assert p.input_value("#startMission")=="-1"
    for row in p.locator(".starters").all():
        row.locator("button").first.click()
    p.fill("#mapCode","513112")
    capture("op-recruit")
    p.click("#campaign")
    accept()
    assert ev("run.format===4&&run.op.index===0")
    # Use the actual loot interaction, check one revived and one lost.
    ev("""window.fallen=team[2].name;window.injured=team[1].name;
        Object.assign(people[0],caches[0],{ap:2});selected=0;
        interact()""")
    p.wait_for_function("!busy()")
    assert ev("caches.length===1&&people[0].salvageParts>0")
    ev("""people[2].hp=0;people[1].revived=true;cards()""")
    p.click(".agent.sos")
    assert ev("notice.includes(fallen)")
    p.keyboard.press("w")
    p.wait_for_selector("#backup")
    assert "Beute 1/2" in p.locator("#brief").inner_text()
    p.click("#backTeam")
    ev("""
        living(false).forEach(v=>v.hp=0);
        phase='victory'; delay=0;""")
    p.wait_for_selector("#hq")
    capture("op-hq")
    p.click("#hqView")
    capture("op-room")
    p.click('[data-station="shop"]')
    assert p.locator("[data-mod]").count()==6
    p.click("#hqView")
    p.keyboard.press("Escape")
    p.wait_for_selector("#hqLaunch")
    p.click('[data-tab="team"]')
    assert ev("run.op.active.length===2&&run.op.graves[0].name===fallen&&run.op.parts>=2")
    before=ev("JSON.stringify(run.op.roster.map(a=>a.offer))")
    p.reload()
    p.click("#loadGame")
    p.wait_for_selector("#hq")
    ev("noise=false;musicOn=false")
    assert before==ev("JSON.stringify(run.op.roster.map(a=>a.offer))")
    assert p.is_disabled("#hqLaunch")
    promote_all()
    p.click('[data-tab="shop"]')
    # Select the actual surviving active agent, never a roster position that
    # may change when a casualty is removed or a mercenary joins.
    workshop_name=ev("run.op.active[0]")
    workshop_index=ev("n=>run.op.roster.findIndex(a=>a.name===n)",workshop_name)
    p.click(f'[data-agent="{workshop_index}"]')
    capture("op-workshop")
    p.locator('[data-mod="0"]').click()
    assert ev("n=>run.op.roster.find(a=>a.name===n).upgrades.includes(0)",workshop_name)
    p.click('[data-tab="loot"]')
    capture("op-loot")
    p.locator("[data-loot]:enabled").first.click()
    assert ev("n=>run.op.roster.find(a=>a.name===n).module===run.op.reports[0].loot[0]",workshop_name)
    with p.expect_download() as downloaded:
        p.click("#hqSave")
    exported=downloaded.value.path()
    p.reload()
    p.set_input_files("#readGame",exported)
    p.wait_for_selector("#hq")
    ev("musicOn=false;noise=false")
    assert ev("n=>run.op.roster.find(a=>a.name===n).module===run.op.reports[0].loot[0]&&run.op.stash.every(n=>n===0)",workshop_name)
    p.click('[data-tab="market"]')
    capture("op-market")
    recruit_one()
    recruit_one()
    assert ev("run.op.credits<0&&run.op.active.length===4")
    p.click('[data-tab="report"]')
    capture("op-report")
    p.click("#hqLaunch")
    accept()
    assert ev("n=>team.some((a,i)=>a.name===n&&a.upgrades.includes(0)&&people[i].maxHp===maxLife(a))&&team.every(a=>a.name!==run.op.graves[0].name&&!a.rest)",workshop_name)
    for i in range(1,6):
        assert ev("run.op.index")==i
        print("Job",i,ev("currentJob().type"))
        assert ev("people[4].mods.aim===run.op.index*2&&!missionWon()")
        ev("""switch(currentJob().type){
        case 'boss': people[8].hp=0;break;
        case 'clear':living(false).forEach(v=>v.hp=0);break;
        case 'data':hacked=true;Object.assign(people[0],exitTile,{deck:false});break;
        case 'hunt':living(false).filter(v=>v.officer).forEach(v=>v.hp=0);break;
        case 'cargo':caches=[];break;
        }
        if(!missionWon())throw Error('Missing win');
        phase='victory';delay=0""")
        p.wait_for_selector("#hq")
        if i==5: break
        if i==1:
            assert ev("run.op.roster.every(a=>!a.rest)&&run.op.roster.length===5")
            p.click('[data-agent="0"]')
            p.click("#hqAssign")
            p.click('[data-agent="1"]')
            p.click("#hqAssign")
            assert ev("run.op.active.includes(run.op.roster[1].name)")
        promote_all()
        p.click("#hqLaunch")
        accept()
    assert ev("run.op.result==='won'&&!readSave()")
    capture("op-won")
    p.click("#newOperation")
    p.wait_for_selector("#campaign")
    assert p.is_disabled("#loadGame")
    assert not errors,errors
    browser.close()
    print("New campaign, economy, death, reserve, recovery and boss OK")
