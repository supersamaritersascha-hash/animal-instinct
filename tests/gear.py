"""Smoke-test all 18 equipment animations and the setup dialog in Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport=dict(width=1366,height=768))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path('dist/index.html').resolve().as_uri())
    p.set_default_timeout(5000)
    p.click('#classic')
    p.wait_for_selector('.agent')
    p.keyboard.press('w')
    assert p.locator('#guns button').count()==10 and p.locator('#tools button').count()==8
    p.click('[data-w="8"]')
    p.click('[data-kit="3"]')
    p.click('#roster button:nth-child(3)')
    p.click('[data-w="5"]')
    p.click('#equip')
    assert p.evaluate('people[0].kit===3 && people[0].ammo===1 && people[2].w===5 && selected===2')
    p.click('#arsenal')
    p.click('#standard')
    p.keyboard.press('Escape')
    assert p.evaluate('people[0].kit===3 && people[2].w===5')
    p.keyboard.press('w')
    p.click('#standard')
    p.click('#equip')
    p.keyboard.press('1')
    p.keyboard.press('q')
    p.mouse.click(*p.evaluate('''()=>{let [a,b]=pos(people[5]);return [ox+a*sc,oy+(b-21)*sc]}'''))
    assert p.evaluate('aimTile===people[5]')
    p.keyboard.press('Space')
    p.wait_for_function('!motion')
    assert p.evaluate('people[0].uses===1 && people[5].x===3 && people[5].y===6')
    p.click('#hit')
    p.click('#hit')
    p.wait_for_function('!motion')
    assert p.evaluate('people[5].hp===3 && people[5].x===4')
    p.keyboard.press('w')
    assert 'Neu starten' in p.text_content('#equip')
    p.click('#equip')
    p.evaluate("""()=>{
      const raf=window.requestAnimationFrame;
      window.requestAnimationFrame=()=>{};
      const draw=()=>frame(last);
      const simulate=()=>{for(let i=0;motion&&i<50;i++){update(.05);if(i%3===0)draw()}
      if(motion)throw Error('unfinished animation')};
      noise=false;
      try{
        for(let w=0;w<10;w++){
          loadout[0]=[w,0]; reset(); Object.assign(people[4],{x:3,y:6});
          command(people[4]); draw(); command(people[4]); simulate()
        }
        for(let k=0;k<8;k++){
          loadout[0]=[0,k]; reset(); people[0].hp=7;
          if(k!==0) Object.assign(people[4],{x:3,y:6});
          const target=k===5||k===3?people[0]:k===0?people[5]:people[4];
          selectKit(); if(!aimTile)command(target);draw();command(target);
          if(!motion)throw Error('invalid kit '+k);
          simulate()
        }
      }finally{window.requestAnimationFrame=raf;loadout=startingGear();reset()}
    }""")
    assert not errors,errors
    print('18 animations OK')
    browser.close()
