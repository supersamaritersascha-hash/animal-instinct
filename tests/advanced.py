"""Use the combat HUD and reload a partially chosen two-step promotion."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport={"width": 1366, "height": 768})
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(30000)
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.wait_for_selector("#campaign")
    p.evaluate("""noise=false;musicOn=false;
    const roster=recruit(); roster[0].w=3;roster[0].kit=3;
    beginRun(roster,true,undefined,1);$('accept').click();
    window.a=people[0];window.v=people[4];window.fallen=people[1];
    for(const enemy of living(false))enemy.waiting=false;
    Object.assign(a,{x:15,y:11,ap:4});
    Object.assign(v,{x:16,y:11,waiting:false});
    Object.assign(fallen,{x:15,y:10,hp:0,ap:0,down:1});
    refreshRecon();cards();focusAgent(a);
    """)
    assert p.is_visible("#breach") and p.is_visible("#revive")
    p.click("#revive")
    assert p.evaluate("fallen.revived&&fallen.hp>0&&!fallen.ap")
    p.keyboard.press("b")
    assert p.evaluate("v.stunned&&partition(a,v).broken&&!lineBlocked(a,v)")
    p.evaluate("""v.stunned=false;groundView=true;cards()""")
    p.click("#suppress")
    p.mouse.click(*p.evaluate("(()=>{const [x,y]=pos(v);return [ox+x*mag*sc,oy+(y-28)*mag*sc]})()"))
    assert p.evaluate("mode==='suppress'&&aimTile===v")
    p.keyboard.press("Space")
    p.wait_for_function("!motion&&v.pinned")
    assert p.evaluate("a.ap===1&&v.hp===v.maxHp")
    p.keyboard.press("w")
    p.click("#careerToggle")
    for slot in range(4):
        p.locator("#career button").nth(slot).click()
        assert p.locator("#career .chosen").count()==3
        assert p.locator("#career .future").count()==6
    if os.getenv("SHOTS"):
        p.screenshot(path="/tmp/career80.jpg")
    p.click("#backTeam")
    p.evaluate("phase='done';finishMission(true)")
    first=p.evaluate("run.offers")
    for row in p.locator(".offerRow").all():
        row.locator("button").nth(1).click()
    p.click("#travel")
    p.locator(".offerRow button").first.click()
    after=p.evaluate("[run.offers,run.picks]")
    assert all(not set(a).intersection(b) for a,b in zip(first,after[0]))
    p.reload()
    p.click("#loadGame")
    assert p.evaluate("[run.offers,run.picks]")==after
    assert p.evaluate("run.second&&run.squad.every(a=>a.perks.length===4)")
    assert not errors,errors
    print("Revival, breach, suppression, new offers and middle checkpoint OK")
    browser.close()
