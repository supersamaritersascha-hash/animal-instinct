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
    assert not errors
    browser.close()
