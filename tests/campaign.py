"""Drive two reproducible trial runs through all three missions in Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(viewport=dict(width=1170,height=700))
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(Path('dist/index.html').resolve().as_uri())
 p.wait_for_selector('#campaign')
 p.evaluate("noise=false;musicOn=false")
 for seed in [159207,34695]:
  result=p.evaluate("""seed=>{
   const orig=Math.random;
   Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
   const roster=recruit();beginRun(roster,true,roster.map(a=>offerPerks(a)[1])); $("accept").click();
   const results=[team.map(a=>weapons[a.w])];
   let retries=0;
   for(let s=0;s<3;s++){
    if(s===2){
      for(const u of living(true)){
        selected=u.i;
        if(canWatch(u.w)&&u.ammo)overwatch();
      }
      if(!busy())endTurn();
    }
    for(let i=0;i<13000 && phase!=='done';i++){
      if(!busy()){
        const u=living(true).find(a=>a.ap);
        if(!u)endTurn();
        else{
          selected=u.i;
          let targets=living(false).sort((a,b)=> (b.boss?10:0)-(a.boss?10:0)+dist(a,u)-dist(b,u));
          const q=targets.map(b=>plan(u,b)).find(q=>!q.error);
          let priority=targets.find(a=>!kitPlan(u,a).error&&[7,2,1].includes(u.kit));
          if(s===2&&stock.frag&&(people[8].hp<=4||!q||q.target!==people[8]||q.damage*q.hits*q.chance<400)&&dist(u,people[8])<=6&&!wallTrace(u,people[8])&&!living(true).some(a=>blast(people[8],"frag").damage.has(a))){selectGrenade("frag");aimTile=cellOf(people[8]);aimGrenade(people[8])}
          else if(u.kit===5&&!u.barrier&&u.uses&&u.ap===3){selectKit();useKit(u)}
          else if(u.kit===3&&u.hp<=u.maxHp-3&&u.uses){selectKit();aimTile=u;useKit(u)}
          else if(s===2&&q?.target.boss)perform(q);
          else if(priority&&(u.kit===7||u.kit===2||!q)){selectKit();aimTile=priority;useKit(priority)}
          else if(s===1&&!hacked&&interactable(u)===consoleTile)interact();
          else if(q)perform(q);
          else if(u.w>1&&!u.ammo)reloadGun(u);
          else {
            const dest=hacked?exitTile:consoleTile;
            let track=s===1&&(!targets.length||u.i===0)&&!high(u)?path(u,dest,!hacked):null;
            if(!track?.length)track=targets.map(b=>path(u,b,true)).filter(p=>p?.length).sort((a,b)=>a.length-b.length)[0];
            if(!track){if(canWatch(u.w)&&u.ammo)overwatch();else endTurn()}
            else if(u.w>=2&&u.ap===1&&canWatch(u.w)&&targets.length&&dist(u,targets[0])<10)overwatch();else perform(plan(u,track[min(track.length,movePace(u))-1]));
          }
        }
      }
      update(.05);
    }
    // Exercise the real checkpoint when the final encounter wipes the squad.
    if(s===2 && phase==="done" && !living(true).length && retries<2){
      retries++;
      $("retry").click(); $("accept").click();
      if(people[8].hp!==45 || run.stage!==2)throw Error("Invalid boss checkpoint");
      s--;
      continue;
    }
    results.push([turn,phase,dlg.querySelector('h2')?.textContent,living(true).length,people[8].hp,retries]);
    if(!run.van||phase!=='done')break;
    for(let i=0;i<2;i++){
      for(const row of dlg.querySelectorAll('.offerRow'))row.querySelectorAll('button')[s?0:1].click();
      $("travel").click();
    }
    $("accept").click();
   }
   Math.random=orig;
   return results;
  }""",seed)
  print(result,flush=True)
  assert len(result)==4 and result[-1][1]=="done"
  assert result[-1][2]=="Green Venom · Sieg" and result[-1][4]==0
  if seed==159207:
   p.click("#retry")
   assert p.evaluate("run.stage===2 && people[8].hp===45 && team.every(a=>a.perks.length===5)")
   p.click("#accept")
   p.evaluate("people.slice(0,4).forEach(u=>u.hp=0);phase='defeat';delay=0;advance(.05)")
   assert p.text_content("#modal h2")=="Einsatz gescheitert"
   p.click("#retry")
   assert p.evaluate("people[0].hp>0 && run.stage===2 && dlg.open")
   p.click("#accept")

 p.reload()
 p.click("#loadGame")
 assert p.evaluate("run.stage===2 && people[8].hp===45 && team.every(a=>a.perks.length===5)")
 p.click("#accept")
 p.keyboard.press("w")
 with p.expect_download() as downloaded:
  p.click("#backup")
 p.reload()
 p.set_input_files("#readGame",downloaded.value.path())
 p.wait_for_function("run?.stage===2 && people[8].boss")
 assert p.evaluate("run.assist && team.every(a=>a.perks.length===5)")
 assert not errors,errors
 b.close()
