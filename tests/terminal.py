"""Deployment, roster locks, camera and complete battles on the large map."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    p = browser.new_page(viewport=dict(width=1366,height=768))
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(Path("dist/index.html").resolve().as_uri())
    p.set_default_timeout(12000)
    first = p.locator("#recruits article").first
    first.locator("button").click()
    label = first.inner_text()
    p.click("#roll")
    assert first.inner_text() == label
    p.click("#deploy")
    assert p.evaluate("size===20 && living(false).length===6 && living(true).every(u=>team[u.i].kind===u.kind)")
    p.keyboard.press("c")
    assert p.evaluate("mag < .7")
    p.keyboard.press("3")
    assert p.evaluate("mag>=1 && selected===2")
    p.keyboard.press("w")
    p.click("#redraft")
    p.keyboard.press("Escape")
    assert p.evaluate("!dlg.open && selected===2")
    p.keyboard.press("e")
    p.wait_for_function("phase==='player'&&turn===2", timeout=35000)
    p.evaluate("noise=false;musicOn=false;mixAudio()")
    results = []
    for seed in [11,33,49,82]:
        result = p.evaluate("""seed=>{
          const orig=Math.random;
          Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
          deploy(recruit());
          const lineup=team.map(a=>a.kind);
          for(let j=0;j<13000 && phase!=='done';j++){
            if(!busy()){
              let u=living(true).find(a=>a.ap);
              if(!u) endTurn();
              else {
                selected=u.i;
                let targets=living(false).sort((a,b)=>dist(a,u)-dist(b,u));
                const q=targets.map(b=>plan(u,b)).find(q=>!q.error);
                if(q)perform(q);
                else if(u.w>1&&!u.ammo)reloadGun(u);
                else {
                  let track=targets.map(b=>path(u,b,true)).filter(p=>p?.length).sort((a,b)=>a.length-b.length)[0];
                  if(!track)endTurn();
                  else perform(plan(u,track[min(track.length,u.pace)-1]));
                }
              }
            }
            update(.05);
          }
          Math.random=orig;
          return [phase,turn,dlg.querySelector('h2')?.textContent,lineup];
        }""",seed)
        print(result,flush=True)
        assert result[0]=='done'
        results.append(result)
    p.click(".exit")
    p.click("#practice")
    assert p.evaluate("size===12 && training && callsigns.includes(names[0]) && people.length===8")
    assert not errors,errors
    browser.close()
