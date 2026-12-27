"""Run from the root after npm test. Optional CHROMIUM points to a local installation."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p = browser.new_page(viewport={'width':1366,'height':768})
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(Path('dist/index.html').resolve().as_uri())
    p.click('#classic')
    p.wait_for_selector('.agent')
    assert p.evaluate('backs.length===8 && people[5].duck===1')
    p.keyboard.press('4')
    p.click('#hit')
    p.wait_for_function('people[3].raise===1')
    assert p.evaluate('marked.i===5 && cover(people[3],marked)===0')
    # Music starts on first input and uses one source, also across resets.
    p.wait_for_function('musicSource?.loop && musicGain.gain.value > 0.1')
    assert p.evaluate('Math.abs(musicSource.loopEnd-80)<.1')
    p.evaluate('window.firstTrack=musicSource')
    p.keyboard.press('m')
    p.wait_for_function('musicGain.gain.value < .001 && effectsGain.gain.value > .99')
    p.click('#sound')
    p.keyboard.press('m')
    p.wait_for_function('musicGain.gain.value > .1 && effectsGain.gain.value < .001')
    p.click('#sound')
    p.click('#help')
    p.locator('#volume').fill('13')
    p.wait_for_function('Math.abs(musicGain.gain.value-.13)<.002')
    p.click('.exit')
    assert p.evaluate('musicSource===firstTrack && musicSource.buffer.duration>79.9')
    p.keyboard.press('Escape')
    p.keyboard.press('2')
    p.click('#hit')
    assert p.evaluate('marked.i===5 && people[1].ap===2')
    p.click('#hit')
    p.wait_for_function('!motion')
    assert p.evaluate('people[5].hp===2 && people[1].ap===0')
    p.click('#end')
    p.wait_for_function("phase==='player'&&turn===2")
    assert p.evaluate('living(true).every(u=>u.ap===2)')
    p.click('#mode')
    p.click('#yes')
    p.click('#hit')
    p.wait_for_function('!motion')
    assert p.evaluate('people[4].y===1&&training')
    p.click('#weapon')
    p.click('[data-w="1"]')
    p.click("#equip")
    assert p.evaluate('people[0].w===1')
    assert p.evaluate('Promise.all(sampleCache).then(a=>a.length===18&&a.every(b=>b.duration>0.1))')
    p.click('#mode')
    p.click('#yes')
    # Actual map clicks, including selection of a projected elevated tile.
    def tile(x,y,lift=0):
        px,py=p.evaluate('''([x,y,lift])=>{
            let [a,b]=pos({x,y})
            return [ox+a*sc*mag,oy+(b-lift)*sc*mag]
        }''',[x,y,lift])
        p.mouse.click(px,py)
    p.keyboard.press('4')
    assert p.is_disabled('#weapon') and '3/3' in p.inner_text('#weapon')
    tile(4,11)
    p.wait_for_function('!motion && high(people[3])',timeout=5000)
    assert p.evaluate('people[3].ap===1')
    tile(8,2,15)
    assert p.evaluate('marked?.t===4')
    p.wait_for_function('document.getElementById("label").innerText.includes("Kettenreaktion")',timeout=2000)
    p.keyboard.press('Space')
    p.wait_for_function('!motion')
    assert p.evaluate('people[4].hp===1&&people[6].hp===6&&fires.length===2')
    p.evaluate('startTurn()')
    p.keyboard.press('4')
    assert p.is_enabled('#weapon') and '2/3' in p.inner_text('#weapon')
    p.keyboard.press('n')
    p.wait_for_function('!motion')
    assert p.evaluate('people[3].ap===1&&people[3].ammo===3')
    p.click('#watch')
    assert p.evaluate('people[3].watch')
    p.keyboard.press('h')
    assert p.evaluate('groundView')
    p.evaluate('reset()')
    p.keyboard.press('2')
    p.click('#frag')
    tile(7,5,21)
    assert p.evaluate('aimTile?.x===7&&aimTile.y===5')
    p.click('#hit')
    p.wait_for_function('!motion')
    assert p.evaluate('people[5].hp===4&&stock.frag===0')
    p.keyboard.press('s')
    tile(5,7,10)
    p.keyboard.press('Space')
    p.wait_for_function('!motion')
    assert p.evaluate('clouds.length&&stock.smoke===0')
    p.evaluate('reset()')
    # Advance simulated time for entire fights without waiting for each animation.
    for play, title in [(False,'Einsatz gescheitert'),(True,'Pier gesichert')]:
        result = p.evaluate("""play=>{
          const orig=Math.random;let seed=17;
          Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
          noise=false;
          for(let j=0;j<8000&&phase!=='done';j++){
            if(!busy()){
              let u=living(true).find(a=>a.ap);
              if(!u||!play) endTurn();
              else{
                selected=u.i;
                let targets=living(false).sort((a,b)=>a.hp-b.hp);
                const q=targets.map(b=>plan(u,b)).find(q=>!q.error);
                if(q)perform(q);
                else if(u.w>1&&!u.ammo)reloadGun(u);
                else{
                  let p=targets.map(b=>path(u,b,true)).filter(p=>p?.length).sort((a,b)=>a.length-b.length)[0];
                  if(!p)endTurn();
                  else perform(plan(u,p[min(p.length,stride[u.i])-1]));
                }
              }
            }
            update(.05);
          }
          Math.random=orig;
          return [phase,turn,dlg.querySelector('h2')?.textContent];
        }""",play)
        print(result)
        assert result[2]==title
        p.click('.exit')
        assert p.evaluate('turn===1&&people.every(u=>u.hp===u.maxHp)')
    for w,h in [(1366,768),(1024,768),(768,530),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.keyboard.press('4')
        if os.getenv('SNAPS'):
            p.screenshot(path=f'../qa{w}.png')
        assert p.evaluate('''[...document.querySelectorAll('#actions button,#skills button,.agent,#nav button')].every(b=>{
           const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+.1
        })''')
    assert not errors, errors
    browser.close()
