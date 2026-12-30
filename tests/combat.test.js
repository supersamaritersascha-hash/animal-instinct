import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync as read } from "node:fs";
import vm from "node:vm";
import { route } from "../src/combat/route.js";
function match() {
  const pier = JSON.parse(read("maps/pier09.json"));
  const env = {
    pier,
    route,
    document: {
      createElement: () => ({
        getContext() {
          return {};
        },
      }),
      getElementById: () => ({ getContext() {} }),
    },
    Image: class {},
    home() {},
    focusAgent() {},
    cards() {},
    refreshActions() {},
    sfx() {},
    tip() {},
    playSample() {},
    hurtVoice() {}, dryFire() {},
    camera() {},
    setTimeout() {},
    yellow: "",
    ink: "",
    cyan: "",
    red: "",
    ...JSON.parse(read("data/catalog.json")),
    Math,
    dlg: null,
  };
  vm.createContext(env);
  const source = [
    "operation",
    "variants",
    "blocks", "combat/powers",
    "state",
    "recon",
    "perks",
    "campaign",
    "mantis",
    "movement",
    "combat/equipment",
    "combat/advanced",
    "combat/syndicate",
    "combat/rules",
    "combat/tactics",
    "combat/turns",
    "render/pose",
    "combat/actions",
  ]
    .map((p) => read("src/" + p + ".js", "utf8"))
    .join("\n;\n");
  vm.runInContext(
    source +
      `
 function choose(i){selected=i}
 props=pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d})).concat(pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})))
 W=1200;H=800;ox=600;oy=400;sc=1
 reset();
 function finish(){for(let i=0;motion&&i<200;i++)update(.05);if(motion)throw Error('Aktion hängt')}
 `,
    env,
  );
  return (js) => vm.runInContext(js, env);
}
test("Anvisieren ohne AP-Verbrauch und Nahkampf mit Anlauf", () => {
  let run = match();
  run("choose(1);command(people[5])");
  assert.equal(run("people[1].ap"), 2);
  assert.equal(run("marked.i"), 5);
  run("command(people[5]);finish()");
  assert.equal(run("people[5].hp"), 2);
  assert.equal(run("people[1].ap"), 0);
});
test("Schuss beendet Agentenzug, Nachladen kostet 1 AP", () => {
  const run = match();
  run("perform(plan(people[3],people[7]));finish()");
  assert.equal(run("people[3].ap"), 0);
  assert.equal(run("people[3].ammo"), 2);
  run("startTurn();reloadGun(people[3]);finish()");
  assert.equal(run("people[3].ammo"), 3);
  assert.equal(run("people[3].ap"), 1);
});
test("Deckung gilt von vorn, Flanke bleibt offen, Container blockiert", () => {
  const run = match();
  run("props=[{x:3,y:3,w:1,d:1,t:3}]");
  assert.equal(run("cover({x:1,y:3},{x:4,y:3})"), 22);
  assert.equal(run("cover({x:4,y:1},{x:4,y:3})"), 0);
  assert.ok(run("props[0].t=1;lineBlocked({x:1,y:3},{x:5,y:3})"));
});
test("Ungültiger Zug kostet nichts, besiegte Figuren blockieren kein Feld", () => {
  const run = match();
  run("command({x:0,y:0})");
  assert.equal(run("people[0].ap"), 2);
  assert.ok(run("people[0].hp=0;!blocked(2,6)"));
});
test("Alle Wachen handeln und die nächste Runde füllt AP auf", () => {
  const run = match();
  run('endTurn();for(let i=0;phase==="enemy"&&i<500;i++)update(.05)');
  assert.equal(run("turn"), 2);
  assert.ok(
    run("living(true).every(u=>u.ap===2)&&living(false).every(u=>u.ap===0)"),
  );
});
test("Training und Zurücksetzen", () => {
  let run = match();
  run("reset(true);command(people[4]);finish()");
  assert.equal(run("people[4].y"), 1);
  assert.equal(run("people[4].hp"), 7);
  run("reset(false)");
  assert.ok(run("people[4].y===2&&people[0].ap===2&&turn===1&&!training"));
});
test("Rückstoß setzt erst beim Treffer ein", () => {
  const run = match();
  run(
    "people[0].x=6;people[0].y=3;command(people[4]);command(people[4]);update(.05)",
  );
  assert.equal(run("people[4].y"), 2);
  run("finish()");
  assert.equal(run("people[4].y"), 1);
  assert.equal(run("people[4].hp"), 2);
});
test("Volldeckung schützt die Ecke, sperrt direkte Sicht und lässt die Flanke offen", () => {
  const run = match();
  run(
    "props=[{x:3,y:3,w:1,d:1,t:1}];people[4].x=4;people[4].y=3;people[3].x=1;people[3].y=3;settle(people[4],1)",
  );
  assert.equal(run("people[4].lean"), -1);
  assert.equal(
    run("plan(people[3],people[4]).error"),
    "Container versperrt die Sicht",
  );
  run("people[3].x=2;people[3].y=0");
  assert.equal(run("plan(people[3],people[4]).armor"), 40);
  assert.equal(run("plan(people[3],people[4]).chance"), 56);
  run("people[3].x=4");
  assert.equal(run("cover(people[3],people[4])"), 0);
  assert.equal(run("plan(people[3],people[4]).chance"), 96);
});
test("Hocke, Aufrichten und Rückkehr hinter das Fass", () => {
  const run = match();
  run("props=[{x:5,y:9,w:1,d:1,t:4}];settle(people[3],1)");
  assert.equal(run("people[3].duck"), 1);
  run("choose(3);command(people[7]);update(.2)");
  assert.equal(run("people[3].duck"), 0);
  run("command(people[7]);finish();update(.2)");
  assert.equal(run("people[3].duck"), 1);
  run("props[0].t=5;update(.2)");
  assert.equal(run("people[3].duck"), 0);
});
test("Gewehr und Schrotflinte zeigen nach hinten perspektivisch verkürzt", () => {
  const run = match();
  for (const i of [2, 3, 4, 6, 7]) {
    const pose = run(
      "gunPose(people[" + i + "],{target:people[0],p:[],angle:-PI/2,t:.2})",
    );
    assert.ok(pose.rear && pose.length < 0.6);
    assert.equal(
      run(
        "gunPose(people[" +
          i +
          "],{target:people[0],p:[],angle:0,t:.2}).length",
      ),
      1,
    );
    assert.ok(
      run(
        "gunTip(people[" +
          i +
          "],{target:people[0],p:[],angle:-PI/2,t:.2})[1]<pos(people[" +
          i +
          "])[1]-50",
      ),
    );
  }
});
test("Pro Schritt spielt genau eine abwechselnde Aufnahme", () => {
  const run = match();
  run(
    "const calls=[];playSample=(i)=>calls.push(i);reset(true);props=[];command({x:2,y:1});finish()",
  );
  assert.equal(run("calls.join(',')"), "5,6,7,8,5");
});
test("Dachroute, Aufstieg, Schussbonus, Leiterabstieg", () => {
  const run = match();
  run("choose(3);const roof={x:4,y:11},u=people[3],v=people[5]");
  assert.equal(run("roofs.size"), 12);
  assert.equal(
    run("JSON.stringify(path(u,roof))"),
    '[{"x":5,"y":11},{"x":4,"y":11}]',
  );
  assert.ok(run("!canStep({x:4,y:10},roof)&&canStep(roof,{x:5,y:11})"));
  run("command(roof);for(let i=0;i<10;i++)update(.05)");
  assert.ok(run("motion.climb&&u.lift>0&&u.lift<54"));
  run("finish()");
  assert.ok(
    run(
      "u.ap===1&&high(u)&&plan(u,v).bonus===15&&plan(u,v).chance===97&&!edges(u).length",
    ),
  );
  run("command({x:5,y:11});finish()");
  assert.ok(run("!high(u)&&u.ap===0&&u.lift==null"));
});
test("Reichweitenvorschau entspricht den einzelnen Wegen", () => {
  const run = match();
  assert.ok(
    run(
      "people.every(u=>rangeFor(u,5).every(f=>JSON.stringify(path(u,f))===JSON.stringify(f.p)))",
    ),
  );
});
test("Ein Schuss zerstört die Kiste und öffnet das Feld", () => {
  const run = match();
  run("choose(3);const box=propAt(7,4);command(box);command(box);finish()");
  assert.ok(
    run(
      "!blocked(7,4)&&!edges(people[5]).length&&people[3].ammo===2&&people[3].ap===0",
    ),
  );
});
test("Kettenreaktion, Feuer beim Betreten und Reset", () => {
  const run = match();
  run("choose(3);const k=propAt(8,2);command(k)");
  assert.match(run("describe(plan(people[3],marked))"), /Kettenreaktion/);
  run("command(k);finish()");
  assert.ok(
    run(
      "people[4].hp===1&&people[6].hp===6&&!propAt(7,1)&&!propAt(8,2)&&fires.length===2",
    ),
  );
  run("endTurn();perform(plan(people[6],{x:8,y:2}));finish()");
  assert.equal(run("people[6].hp"), 4);
  assert.ok(run("startTurn();burning(k)"));
  assert.ok(run("startTurn();!burning(k)"));
  assert.ok(run("reset();propAt(8,2).hp===1&&propAt(7,1).hp===1"));
});
test("Granaten warnen vor Verbündeten, verbrauchen erst beim einzelnen Zielklick", () => {
  const run = match();
  run("selectGrenade('frag');command(people[7])");
  assert.ok(run("stock.frag===1&&people[0].ap===2&&!motion"));
  assert.match(run("warning(blast(people[0],mode))"), /ACHTUNG/);
  run("command(people[0]);finish()");
  assert.ok(run("people[0].hp===9&&stock.frag===0&&people[0].ap===1"));
  run(
    "reset();choose(1);selectGrenade('frag');command(people[5]);finish()",
  );
  assert.ok(run("people[5].hp===4&&!propAt(7,4)&&stock.smoke===1"));
});
test("Rauch sperrt Sicht in beiden Richtungen bis zum Rundenwechsel", () => {
  const run = match();
  run(
    "choose(3);const a=people[3],b=people[7];selectGrenade('smoke');command({x:7,y:8});finish()",
  );
  assert.ok(
    run(
      "lineBlocked(a,b)&&lineBlocked(b,a)&&plan(a,b).error.includes('Rauch')",
    ),
  );
  assert.ok(run("startTurn();!lineBlocked(a,b)&&stock.smoke===0"));
});
test("Reaktionsfeuer unterbricht einen Weg einmal und lässt ihn fortsetzen", () => {
  const run = match();
  run(
    "choose(3);overwatch();endTurn();const v=people[5],gun=people[3];perform(plan(v,{x:5,y:5}));for(let i=0;i<4;i++)update(.05)",
  );
  assert.ok(run("motion.resume&&motion.u===gun&&gun.ammo===2&&v.x===6"));
  run("finish()");
  assert.ok(
    run("v.hp>0&&v.x===5&&v.y===5&&v.ap===1&&!gun.watch&&gun.ammo===2"),
  );
});
test("Tödliches Reaktionsfeuer bricht eine Nahkampfaktion ab", () => {
  const run = match();
  run(
    "choose(3);overwatch();endTurn();const v=people[5];v.hp=1;perform(plan(v,people[1]));for(let i=0;i<6;i++)update(.05);motion.chance=100;finish()",
  );
  assert.ok(run("!v.hp&&people[1].hp===10&&people[3].ammo===2"));
});
test("Kein Munitionsverbrauch bei verdeckter Sicht und wirkungsloser Wache", () => {
  const run = match();
  run(
    "choose(3);overwatch();endTurn();clouds=[{x:5,y:10}];perform(plan(people[5],{x:5,y:5}));finish();startTurn()",
  );
  assert.ok(run("people[3].ammo===3&&!people[3].watch"));
});
test("Schläger stößt Ziel vom Dach, Sturz kostet 3 LP", () => {
  const run = match();
  run(
    "Object.assign(people[0],{x:3,y:11});Object.assign(people[6],{x:4,y:11});perform(plan(people[0],people[6]));finish()",
  );
  assert.ok(run("people[6].x===5&&people[6].hp===4&&!high(people[6])"));
});
test("Fass im Nahkampf warnt auch vor Schaden nach einem Anlauf", () => {
  const run = match();
  run("const barrel=propAt(3,3),q=plan(people[0],barrel)");
  assert.ok(run("describe(q).includes('ACHTUNG! '+names[0]+' −6')"));
  run("perform(q);finish()");
  assert.equal(run("people[0].hp"), 7);
});
test("Alle 80 Ausrüstungspaare starten mit dem passenden Vorrat", () => {
  const run = match();
  assert.ok(
    run(`weapons.length===10&&extras.length===8&&weapons.every((w,i)=>extras.every((k,j)=>{
 loadout[0]=[i,j];reset();const a=people[0];
 return a.w===i&&a.kit===j&&a.ammo===capacity[i]&&a.uses===k[2]
 }))`),
  );
});
test("Jede Primärwaffe führt den geplanten Angriff vollständig aus", () => {
  const run = match();
  for (let i = 0; i < 10; i++) {
    run(
      `loadout[0]=[${i},1];reset();Object.assign(people[4],{x:3,y:6,hp:30});`,
    );
    run("perform({...plan(people[0],people[4]),chance:100});finish()");
    assert.equal(
      run("30-people[4].hp"),
      [5, 6, 7, 6, 8, 10, 4, 5, 6, 5][i],
      "Waffe " + i,
    );
    assert.equal(run("people[0].ap"), [0, 1, 6].includes(i) ? 1 : 0);
    assert.ok(run("people[0].w<2||people[0].ammo===capacity[people[0].w]-1"));
  }
});
test("MG nach Bewegung, Scharfschützengewehr im Nahbereich und Armbrust gegen Deckung", () => {
  const run = match();
  run(
    "const a=people[0],v=people[4];Object.assign(v,{x:4,y:4});Object.assign(a,{w:5,ammo:2})",
  );
  assert.equal(run("plan(a,v).chance-plan({...a,ap:1},v).chance"), 20);
  assert.equal(run("plan({...a,w:4},v).penalty"), 30);
  run("Object.assign(a,{x:4,y:1});");
  assert.equal(run("plan(a,v).armor"), 22);
  assert.equal(run("plan({...a,w:8},v).armor"), 0);
});
test("Granatwerfer schießt über Container und verbraucht eine Ladung", () => {
  const run = match();
  run(
    "loadout[0]=[7,1];reset();props=[{x:3,y:6,t:1,w:1,d:1}];const a=people[0],v=people[4];Object.assign(v,{x:5,y:6});overwatch()",
  );
  assert.ok(
    run("!a.watch&&lineBlocked(a,v)&&plan(a,v).area.damage.get(v)===5"),
  );
  run("perform(plan(a,v));finish()");
  assert.ok(run("v.hp===2&&a.ammo===0&&plan(a,v).error.includes('Magazin')"));
});
test("Feuerkegel trifft Freund und Feind, zündet Fässer und verschont den Schützen", () => {
  const run = match();
  run(
    "loadout[0]=[9,1];reset();const a=people[0],v=people[4];Object.assign(v,{x:5,y:6});Object.assign(people[1],{x:4,y:6});const barrel=propAt(3,3);Object.assign(barrel,{x:6,y:6});const q=plan(a,v)",
  );
  assert.match(run("describe(q)"), /ACHTUNG/);
  run("perform(q);finish()");
  assert.ok(
    run("v.hp===1&&people[1].hp===5&&a.hp===13&&burning(v)&&!propAt(6,6)"),
  );
});
test("Enterhaken und Schläger funktionieren in einer Runde", () => {
  const run = match();
  run("const a=people[0],v=people[5];selectKit()");
  assert.ok(run("!kitPlan(a,v).error&&a.ap===2&&a.uses===2"));
  run("command(v);finish()");
  assert.ok(run("v.x===3&&v.y===6&&a.ap===1&&a.uses===1"));
  run("command(v);command(v);finish()");
  assert.ok(run("v.hp===3&&v.x===4&&v.y===6"));
});
test("Pistole nutzt eigene Munition, Messer ist unbegrenzt", () => {
  const run = match();
  run(
    "loadout[0]=[3,1];reset();const a=people[0],v=people[5];a.ammo=0;selectKit();command(v);motion.chance=100;finish()",
  );
  assert.ok(run("a.ammo===0&&a.uses===2&&v.hp===5"));
  run(
    "a.kit=2;a.uses=0;Object.assign(v,{x:3,y:6});selectKit();command(v);finish()",
  );
  assert.ok(run("a.uses===0&&v.hp===1"));
});
test("Sanitätsset, Schild und Drohne samt Ablauf", () => {
  const run = match();
  run(
    "loadout[0]=[3,3];reset();const a=people[0],v=people[5];selectKit();command(a)",
  );
  assert.ok(run("!aimTile&&a.uses===2"));
  run("a.hp=10;command(a);finish()");
  assert.ok(run("a.hp===13&&a.ap===1&&a.uses===1"));
  run("a.kit=5;selectKit();command(aimTile);finish();wound(a,3)");
  assert.ok(run("a.barrier===2&&a.hp===13"));
  run("choose(3);selectKit();command(v);finish()");
  assert.ok(run("v.tagged&&plan(people[3],v).armor===0"));
  run("startTurn()");
  assert.ok(run("!a.barrier&&!v.tagged"));
});
test("Sprengladung und Betäubung wirken nur im vorgesehenen Bereich und Zeitraum", () => {
  const run = match();
  run(
    "loadout[0]=[3,6];reset();const v=people[5];Object.assign(v,{x:5,y:6});selectKit();command(v);finish()",
  );
  assert.equal(run("v.hp"), 1);
  run(
    "reset();const a=people[0];a.kit=7;Object.assign(people[5],{x:4,y:6});selectKit();command(people[5]);finish();endTurn()",
  );
  assert.ok(run("people[5].hp===6&&people[5].stunned&&people[5].ap===0"));
  assert.ok(run("startTurn();endTurn();!people[5].stunned&&people[5].ap===2"));
});
test("Pistole zielt unabhängig von der Primärwaffe und feuert synchron aus der Mündung", () => {
  const run = match();
  run(
    "choose(1);const a=people[1],v=people[5];selectKit();a.raise=1;command(v);motion.chance=100;const sounds=[];playSample=i=>sounds.push(i);update(.34)",
  );
  assert.ok(run("v.hp===8&&!sounds.length&&motion.primed"));
  run(
    "update(.02+1e-6);const ray=fx.find(f=>f.type===1),tipXY=pistolPose(a,{v,t:pistolTime}).tip",
  );
  assert.ok(
    run(
      "v.hp===5&&sounds.join(',')==='16'&&ray.x===tipXY[0]&&ray.y===tipXY[1]",
    ),
  );
  assert.ok(
    run("pistolPose(a,{v,t:.4}).kick>0&&pistolPose(a,{v,t:.7}).kick===0"),
  );
  assert.ok(
    run(
      "[[3,3],[7,9],[7,5],[2,9]].every(([x,y])=>{const f={x,y,duck:0};const pose=pistolPose(a,{v:f,t:pistolTime});return pose.tip.every(Number.isFinite)&&pose.dir===(Math.sign(pos(f)[0]-pos(a)[0])||a.dir)})",
    ),
  );
});
test("Drohne markiert erst im Schwebeflug und startet den Rotor nur einmal", () => {
  const run = match();
  run(
    "const sounds=[];playSample=i=>sounds.push(i);choose(3);const v=people[5];selectKit();command(v);for(let i=0;i<27;i++)update(.05)",
  );
  assert.ok(run("!v.tagged&&motion.kit===4"));
  assert.ok(run("for(let i=0;i<4;i++)update(.05);v.tagged&&!!motion"));
  assert.ok(run("finish();sounds.join(',')==='17'&&people[3].ap===1"));
});

function terminalMatch() {
  const run = match();
  run(read("src/draft.js", "utf8"));
  run(`Object.assign(pier, ${read("maps/terminal.json", "utf8")});
    team = recruit(); loadout = team.map(a=>[a.w,a.kit]);
    rebuildRoofs();
    originalProps = pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d})).concat(pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})));
    reset();`);
  return run;
}
test("Einzelne Agenten fixieren, übrige ohne Dopplungen nachziehen", () => {
  const run = terminalMatch();
  assert.ok(
    run(`Array.from({length:300},()=>{
    const r=recruit([false,team[1],false,team[3]]);
    return r[1]===team[1] && r[3]===team[3] && ["kind","w","kit"].every(key=>new Set(r.map(a=>a[key])).size===4)
  }).every(Boolean)`),
  );
});
test("Terminal · Startfelder, Leitern, Bewegungsradius und Kartenrand", () => {
  const run = terminalMatch();
  assert.ok(
    run("size===20 && people.length===10 && people.every(a=>!propAt(a.x,a.y))"),
  );
  assert.ok(
    run(
      "pier.ladders.every(([x,y,i,j])=>high(roofs.get(x*size+y)) && !blocked(i,j) && canStep(roofs.get(x*size+y),{x:i,y:j}))",
    ),
  );
  assert.ok(
    run("blocked(20,0)&&blocked(0,20)&&!blocked(18,18)&&!high({x:1,y:-1})"),
  );
  assert.equal(run("blast({x:19,y:17},'smoke').tiles.length"), 6);
  assert.ok(
    run(
      `people.slice(0,4).every((a,i)=>a.hp===team[i].hp && a.pace===team[i].pace && rangeFor(a,a.pace*2).every(f=>plan(a,f).cost===f.cost))`,
    ),
  );
  assert.ok(run(`people.slice(4).every(b=>path(people[0],b,true)?.length)`));
});
test("Reserve reagiert auf Markierung, Tod des Partners und Rundenzahl", () => {
  const run = terminalMatch();
  assert.equal(run("endTurn(); living(false).filter(a=>a.ap).length"), 2);
  assert.equal(
    run("reset(); people[8].tagged=true; endTurn(); people[9].ap"),
    2,
  );
  assert.equal(run("reset(); people[9].hp=0; endTurn(); people[8].ap"), 2);
  assert.equal(
    run("reset(); turn=3; endTurn(); living(false).filter(a=>a.ap).length"),
    4,
  );
  assert.equal(
    run("reset(); turn=5; endTurn(); living(false).filter(a=>a.ap).length"),
    6,
  );
});
test("Wiesel als Agent, Nahkampfinstinkt und Zusatzgerät gegen Reserve", () => {
  const run = terminalMatch();
  run(
    "team[0]=species[5];loadout[0]=[0,4];reset();Object.assign(people[8],{x:3,y:13})",
  );
  assert.ok(
    run(
      "people[0].kind===5 && people[0].i===0 && !kitPlan(people[0],people[8]).error",
    ),
  );
  assert.equal(run("plan(people[0],people[8]).damage"), 6);
});
test("Patrouille bewegt sich ohne Angriff auf einem freien Abschnitt", () => {
  const run = terminalMatch();
  run("phase='enemy'; patrol(people[8]);");
  assert.equal(run("motion.duty"), "patrol");
  run("finish()");
  assert.ok(run("people[8].x===18 && people[8].waiting && !people[8].ap"));
});
test("Alarm auf Beschuss erfolgt einmal und führt sofort in Deckung", () => {
  const run = terminalMatch();
  run("detectGuards(false,people[6]);detectGuards(false,people[6])");
  assert.ok(
    run(
      "historyLog.length===1 && phase==='alert' && people[7].signalUntil>time",
    ),
  );
  run("for(let i=0;i<200 && phase==='alert';i++) update(.05)");
  assert.ok(
    run(
      "phase==='player' && people.slice(6,8).every(a=>edges(a).length && !a.waiting && !a.scatter)",
    ),
  );
});
test("Reaktionsfeuer löst Alarm aus und beendet die Patrouille", () => {
  const run = terminalMatch();
  run(`phase="enemy";
    Object.assign(people[3],{x:17,y:5,w:3,ammo:3,watch:true,watchAP:2});
    Object.assign(people[8],{hp:20,maxHp:20});
    patrol(people[8]);finish();`);
  assert.ok(run("people[3].ammo===2 && !people[3].watch"));
  assert.ok(run("people[8].scatter && people[8].x===17 && !people[9].waiting"));
});

function campaignMatch(stage) {
  const game = terminalMatch();
  const map = ["terminal", "neon", "glass"][stage];
  game(`Object.assign(pier,${read("maps/" + map + ".json", "utf8")});
    names[10]="Ratte II"; names[11]="Wiesel II";names[12]="Keiler II";names[13]="Wolf II";
    team=team.map(a=>({...a,life:a.hp,perks:[]}));
    run={stage:${stage},squad:team};
    rebuildRoofs();
    originalProps = pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d})).concat(pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})));
    reset();`);
  return game;
}
for (const [stage, length] of [20, 24, 26].entries())
  test("Kampagne · Karte " + length + "×" + length, () => {
    const game = campaignMatch(stage);
    assert.ok(
      game(
        "size===" + length + " && people.every(a=>!propAt(a.x,a.y)||high(a))",
      ),
    );
    assert.ok(
      game(
        "pier.ladders.every(([x,y,i,j])=>high(roofs.get(x*size+y))&&!propAt(i,j)&&canStep(roofs.get(x*size+y),{x:i,y:j}))",
      ),
    );
    assert.ok(
      game("caches.every(f=>!propAt(f.x,f.y)&&path(people[0],f)?.length)"),
    );
    assert.ok(game("people.slice(4).every(a=>path(people[0],a,true)?.length)"));
  });
test("26 Pools mit drei positiven, anwendbaren Perks", () => {
  const g = campaignMatch(0);
  assert.ok(
    g(
      "skills.length===26 && skills.every((row,i)=>row.length===3&&row.every(([name,text,key,n],j)=>name&&text&&n>0&&bonuses({perks:[3*i+j]})[key]===n))",
    ),
  );
  assert.equal(g("new Set(skills.flat().map(p=>p[0])).size"), 78);
});
test("Terminal und Flucht sind beide erforderlich, auch nach Ausschalten aller Gegner", () => {
  const g = campaignMatch(1);
  assert.ok(
    g(
      "!propAt(consoleTile.x,consoleTile.y)&&path(people[0],consoleTile).length && path(consoleTile,exitTile).length",
    ),
  );
  g("living(false).forEach(a=>a.hp=0);Object.assign(people[0],exitTile)");
  assert.ok(g("!missionWon()"));
  g("Object.assign(people[0],consoleTile);interact()");
  assert.ok(g("hacked&&people[0].ap===1&&!missionWon()"));
  assert.ok(g("Object.assign(people[0],exitTile);missionWon()"));
});
test("Vorräte nur einmal nutzbar, Plünderer spart einen AP", () => {
  const g = campaignMatch(1);
  g(
    "const a=people[0];Object.assign(a,caches[0]);a.mods={loot:1};a.hp=1;interact();interact()",
  );
  assert.ok(g("a.hp===4&&a.ap===2&&stock.frag===2&&caches.length===1"));
});
test("Mantis warnt vor Sprüngen und wechselt von Kreuzfeuer zu Revolver und Klingen", () => {
  const g = campaignMatch(2);
  assert.ok(
    g(
      "const boss=people[8]; boss.ap=3;boss.warning&&dist(boss,boss.warning)<=8",
    ),
  );
  g(
    "phase='enemy';bossTurn(boss);finish();Object.assign(boss,{x:10,y:20,ap:3,hp:45});Object.assign(people[0],{x:9,y:20});Object.assign(people[1],{x:9,y:19});bossTurn(boss)",
  );
  assert.equal(g("motion.special"), "Kreuzfeuer");
  assert.equal(g("motion.tiles.length"), 2);
  g("finish();people[0].x=8;people[1].x=8;people[3].x=7;bossTurn(boss)");
  assert.equal(g("motion.special"), "Revolver");
  g("finish();boss.hp=13;people[0].x=9;bossTurn(boss)");
  assert.equal(g("motion.special"), "Klingensturm");
  assert.ok(g("finish();boss.hp=0;missionWon()"));
});
test("Reflexsprung höchstens einmal pro Runde", () => {
  const g = campaignMatch(2);
  g(
    "const b=people[8];function fire(){wound(b,1);motion={u:people[0],target:b,total:1};resolve()}fire()",
  );
  assert.equal(g("motion.special"), "Reflexsprung");
  assert.ok(
    g(
      "finish();for(let i=0;i<5;i++)update(.05);fire(); !motion&&b.dodged===turn",
    ),
  );
});
test("Levelvorteile bleiben bei Missionsneustart erhalten", () => {
  const g = campaignMatch(2);
  g("team[0].perks=[0,28];team[0].life=5;reset()");
  assert.ok(
    g(
      "people[0].maxHp===team[0].hp+4&&people[0].hp===5&&people[0].mods.hunt===2",
    ),
  );
});

test("Kamera: alle vier Projektionen sind invertierbar und verändern keine Kampfregeln", () => {
  const run = match();
  const baseline = run(
    "JSON.stringify([plan(people[3],people[7]),edges(people[5]),path(people[0],{x:3,y:7}),people.map(u=>[u.hp,u.ap,u.x,u.y])])",
  );
  for (let quarter = 0; quarter < 4; quarter++) {
    run("viewTurn=" + quarter);
    assert.ok(
      run(
        "(()=>{for(let x=0;x<size;x++)for(let y=0;y<size;y++){const f=groundWorld(...groundPos({x,y}));if(f.x!==x||f.y!==y)return false;}return true;})()",
      ),
    );
    assert.equal(
      run(
        "JSON.stringify([plan(people[3],people[7]),edges(people[5]),path(people[0],{x:3,y:7}),people.map(u=>[u.hp,u.ap,u.x,u.y])])",
      ),
      baseline,
    );
    assert.ok(run("pier.ladders.every(([x,y,i,j])=>canStep({x,y},{x:i,y:j}))"));
  }
});

test("Dachbrüstungen schützen nur von außen und lassen die Leitern frei", () => {
  for (const stage of [0, 1, 2]) {
    const g = campaignMatch(stage);
    assert.ok(
      g(`pier.rails.length>=10&&pier.rails.every(([x,y,dx,dy])=>{
      const f=roofs.get(x*size+y);
      return high(f)&&!high({x:x+dx,y:y+dy})&&
        cover({x:x+dx*3,y:y+dy*3},f)===22&&
        !pier.ladders.some(([a,b,i,j])=>a===x&&b===y&&i===x+dx&&j===y+dy);
    })`),
    );
    assert.ok(
      g(
        `[...roofs.values()].some(({x,y})=>[0,1,2].every(i=>high({x:x+i,y,deck:true})&&high({x:x+i,y:y+1,deck:true})))`,
      ),
    );
  }
});

test("Alle Häuser haben getrennt erreichbare Innenräume und Dächer", () => {
  for (const stage of [0, 1, 2]) {
    const g = campaignMatch(stage);
    for (const result of g(`pier.buildings.map(r=>{
      const a=people[0],x=r.x,y=r.y,inside=path(a,{x,y}),outside=path(a,{x,y,deck:true});
      return [r.title,inside?.some((p,j)=>partition(inside[j-1]||a,p)?.door),outside?.some(p=>p.deck),outside?.at(-1)?.deck];
    })`))
      assert.ok(result.slice(1).every(Boolean), JSON.stringify(result));
  }
});
test("RELAY: Fenster erlauben Schüsse, Türen erlauben Bewegung, kein Hack durch die Wand", () => {
  const g = campaignMatch(1);
  assert.ok(
    g(`!canStep({x:15,y:9},{x:16,y:9})&&canStep({x:15,y:11},{x:16,y:11})`),
  );
  assert.ok(
    g(
      `!lineBlocked({x:15,y:9},{x:16,y:9})&&lineBlocked({x:15,y:8},{x:16,y:8})`,
    ),
  );
  assert.ok(
    g(
      `const user=people[0];Object.assign(user,{x:15,y:9});!interactable(user)`,
    ),
  );
  assert.ok(
    g(`Object.assign(user,consoleTile);interactable(user)===consoleTile`),
  );
  assert.ok(
    g(
      `const deck={...consoleTile,deck:true};!sameTile(user,deck)&&high(deck)&&!high(user)&&lineBlocked(user,deck)&&!blast(deck,"frag").damage.has(user)`,
    ),
  );
  assert.ok(g(`!blocked(user.x,user.y,true)&&blocked(user.x,user.y,false)`));
});
test("Straßenfahrzeuge sind auf ihrer ganzen Grundfläche Hindernisse und werden zu Wracks", () => {
  const g = campaignMatch(1);
  assert.ok(
    g(
      `const van=propAt(8,1);van.t===7&&propAt(9,4)===van&&blocked(9,4)&&cover({x:8,y:2},{x:10,y:2})===40`,
    ),
  );
  assert.ok(
    g(
      `destroy({}, {x:10,y:2},"frag");const damaged=!van.wreck&&van.damage===1;destroy({}, {x:10,y:2},"frag");damaged&&van.wreck&&cover({x:8,y:2},{x:10,y:2})===22`,
    ),
  );
});
test("Explosionen öffnen Fenster, ein Neustart stellt die Scheibe wieder her", () => {
  const g = campaignMatch(1);
  assert.ok(
    g(`const a={x:15,y:9},b={x:16,y:9};!canStep(a,b)&&!lineBlocked(a,b)`),
  );
  assert.ok(g(`destroy({},a,"frag");canStep(a,b)&&!cover(a,b)`));
  assert.ok(g(`reset();!canStep(a,b)&&cover(a,b)===22`));
});
test("Schuss um die Ecke nur bei freier Seite und Sichtlinie", () => {
  const g = match();
  g(`props=[{x:5,y:5,t:1,w:1,d:3}];const a=people[0],b=people[4];
 Object.assign(a,{x:4,y:5,w:3,ap:2,ammo:4});
 Object.assign(b,{x:8,y:4});`);
  assert.ok(g("lineBlocked(a,b)&&plan(a,b).peek?.y===4"));
  assert.ok(g("people[1].x=4;people[1].y=4;!!plan(a,b).error"));
  assert.ok(g("people[1].y=2;a.y=6;!!plan(a,b).error"));
});
test("Absprung ohne Leiter ist nur abwärts möglich", () => {
  const g = match();
  assert.ok(
    g(
      "const a={x:4,y:11},b={x:4,y:10};high(a)&&!high(b)&&canStep(a,b)&&!canStep(b,a)",
    ),
  );
});

for (const stage of [0, 1, 2])
  test(
    "Reproduzierbare Aufstellungen, freie Zugänge und Missionsziele · " +
      (stage + 1),
    () => {
      const g = campaignMatch(stage);
      g(`const terminal=${read("maps/terminal.json", "utf8")},neonMap=${read("maps/neon.json", "utf8")},glassMap=${read("maps/glass.json", "utf8")};
 function buildVariant(s){
  const level=variant(run.stage,s);
  if(JSON.stringify(level)!==JSON.stringify(variant(run.stage,s)))return false;
  Object.assign(pier,level);
  rebuildRoofs();
  originalProps=pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d})).concat(pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})));
  reset();
  const tiles=new Set();
  for(const a of props)for(let x=a.x;x<a.x+a.w;x++)for(let y=a.y;y<a.y+a.d;y++){
    if(x<0||y<0||x>=size||y>=size||tiles.has(x*size+y))return false;
    tiles.add(x*size+y);
  }
  for(const a of people){
    if(tiles.has(cellId(a)))return false;
    tiles.add(cellId(a));
  }
  if(run.stage===2&&(!people[8].boss||!people.slice(4,8).every(a=>a.kind>=8&&!a.waiting&&a.alarm===1&&a.ammo>0)))return false;
  if(!pier.ladders.every(([x,y,i,j])=>!propAt(i,j)))return false;
  const targets=run.stage===1?[...caches,consoleTile,exitTile]:caches;
  if(!targets.every(f=>!propAt(f.x,f.y)))return false;
  if(s<6&&!targets.every(f=>path(people[0],f)?.length)) return false;
  return true;
 }`);
      const variants = new Set(),
        lineups = new Set(),
        cover = new Set(),
        parking = new Set();
      for (let n = 1; n <= 40; n++) {
        assert.ok(g("buildVariant(" + n + ")"), "Code " + n);
        variants.add(g("JSON.stringify(pier.units)"));
        lineups.add(g("JSON.stringify(pier.foes)"));
        cover.add(
          g("JSON.stringify(pier.cargo.filter(a=>[3,4].includes(a[2])))"),
        );
        parking.add(
          g(
            "JSON.stringify(pier.cargo.filter(a=>a[2]>=6&&a[2]<=9).map(a=>a.slice(0,2)))",
          ),
        );
      }
      for (const v of [variants, lineups, cover]) assert.ok(v.size >= 5);
      if (stage === 1) assert.ok(parking.size >= 5);
    },
  );

function reconMatch() {
  const g = campaignMatch(1);
  g(`pier.foes=[]; const a=people[0], b=people[4];
 for(const p of people)if(p!==a&&p!==b)p.hp=0;
 Object.assign(a,{x:10,y:15,w:3,ammo:3,kit:4,uses:2,ap:2,mods:{}});
 Object.assign(b,{x:10,y:6,waiting:false});
 resetRecon()`);
  return g;
}
test("Aufklärung · verborgene Ziele, Feldscan, Erinnerung und Ablauf", () => {
  const g = reconMatch();
  assert.ok(
    g(
      "!exposed(b)&&plan(a,b).error&&kitPlan(a,b).error&&!warning(blast(b,'frag')).includes(names[b.i])",
    ),
  );
  assert.ok(g("const dest=cellOf(b);!kitPlan(a,dest).error"));
  assert.ok(
    g(
      "selectKit();command(dest);finish();exposed(b)&&!plan(a,b).error&&a.ap===1&&a.uses===1",
    ),
  );
  assert.ok(
    g("turn++;intelTurn();!exposed(b)&&discovered(b)&&recon.memory.has(b.i)"),
  );
  assert.ok(g("turn+=2;refreshRecon();!recon.memory.has(b.i)"));
});
test("Sicht und Schussbahn · Rauch, Teaminformation und Hindernisse", () => {
  const g = reconMatch();
  assert.ok(g("b.y=9;refreshRecon();exposed(b)&&!plan(a,b).error"));
  assert.ok(
    g(
      "clouds=[{x:10,y:12}];refreshRecon();!exposed(b)&&watchTargets(b).length===0",
    ),
  );
  assert.ok(
    g(
      "Object.assign(people[1],{x:11,y:9,hp:3});refreshRecon();exposed(b)&&plan(a,b).error.includes('Rauch')",
    ),
  );
  assert.ok(
    g(
      "people[1].hp=0;refreshRecon();noteNoise(b);!exposed(b)&&recon.sounds.has(b.i)&&!sameTile(recon.sounds.get(b.i),b)",
    ),
  );
  assert.ok(g("clouds=[];refreshRecon();exposed(b)&&!recon.sounds.size"));
});
test("Sicht · getrennte Stockwerke, Rotation und abschaltbarer Testnebel", () => {
  const g = reconMatch();
  assert.ok(
    g(
      "Object.assign(a,{x:16,y:9,deck:true});Object.assign(b,{x:16,y:9});refreshRecon();!exposed(b)&&inSight(a)",
    ),
  );
  assert.ok(g("viewTurn=2;groundView=true;refreshRecon();!exposed(b)"));
  assert.ok(g("run.lab={fog:false};resetRecon();exposed(b)&&lineBlocked(a,b)"));
});
test("Hafen · unsichtbare Gegner verraten sich nicht durch den Laufweg", () => {
  const g = campaignMatch(0);
  g(`pier.foes=[]; const a=people[0], b=people[4];
    for(const p of people)if(p!==a&&p!==b)p.hp=0;
    props=[];roofs.clear();
    Object.assign(a,{x:2,y:9,ap:2,pace:5});
    Object.assign(b,{x:6,y:9,waiting:false});
    clouds=[{x:4,y:9}];resetRecon();`);
  assert.ok(g("!exposed(b)&&path(a,cellOf(b)).length===4"));
  assert.ok(
    g(
      "command(cellOf(b)); finish(); a.x===5 && exposed(b) && b.hp>0 && !sameTile(a,b)",
    ),
  );
});
test("Wachen suchen nach Sichtverlust an der zuletzt beobachteten Stelle", () => {
  const g = reconMatch();
  assert.ok(g("b.y=9;b.w=3;watchTargets(b).includes(a)&&sameTile(b.trail,a)"));
  assert.ok(
    g(
      "clouds=[{x:10,y:12}];a.y=16;refreshRecon();!watchTargets(b).length&&b.trail.y===15",
    ),
  );
  assert.ok(g("b.ap=2;searchLastContact(b);motion.p.length>0&&!motion.target"));
});
test("Entwicklung · 182 eindeutige Perks und fünf Ränge auch bei Spezialisierung", () => {
  const g = campaignMatch(0);
  assert.ok(
    g(`const catalogue=Array.from({length:182},(_,id)=>skill(id));
 new Set(catalogue.map(x=>x[0])).size===182&&catalogue.every(([name,desc,key,n],id)=>desc&&!desc.includes("@")&&bonuses({perks:[id]})[key]===n)`),
  );
  assert.ok(
    g(`[0,1,2].every(j=>Array.from({length:80},(_,i)=>({kind:i%8,w:i%10,kit:Math.floor(i/10),perks:[]})).every(a=>{
 for(let level=1;level<=5;level++){
 const offer=offerPerks(a);
 if(!offer.every((id,k)=>skillPool(id)===poolFor(a)[k]&&!a.perks.includes(id)&&(level!==5||branchIds(skillPool(id)).indexOf(id)>=5)))return false;
 a.perks.push(offer[j])
 }
 return new Set(a.perks).size===5;
 }))`),
  );
});
test("Unterdrückung · 1 AP, 1 Munition, keine Verletzung, genau eine Gegnerphase", () => {
  const g = reconMatch();
  g(
    "b.y=10;b.w=3;b.ammo=3;refreshRecon();const before=b.hp;const chance=plan({...b,ap:2},a).chance",
  );
  assert.ok(g("toggleSuppression();!suppressionPlan(a,b).error&&a.ap===2"));
  assert.ok(
    g("command(b);finish();b.pinned===1&&b.hp===before&&a.ap===1&&a.ammo===2"),
  );
  assert.ok(g("endTurn();b.ap===1&&plan(b,a).chance<chance"));
  assert.ok(g("startTurn();!b.pinned"));
});
test("Kritischer Schlägertreffer und Betäubung", () => {
  const g = reconMatch();
  assert.ok(
    g(`Object.assign(b,{y:14,hp:30,maxHp:30});a.w=0;refreshRecon();
 const q=plan(a,b);perform({...q,crit:100,push:null});finish();b.stunned&&b.hp===30-q.damage-2`),
  );
  assert.ok(g("endTurn();!b.ap"));
  assert.ok(g("startTurn();!b.stunned"));
});
test("Blutung und Gift · Ablauf, Heilung und Sieg durch Folgeschaden", () => {
  const g = reconMatch();
  assert.ok(
    g(
      "inflict(a,'bleed');inflict(a,'poison');let hp=a.hp;tickEffects(true);a.hp===hp-2&&a.bleed===1&&a.poison===2",
    ),
  );
  assert.ok(
    g("a.kit=3;selectKit();command(a);finish();!a.bleed&&!a.poison"),
  );
  assert.ok(
    g(
      "run.stage=0;b.hp=3;inflict(b,'poison');tickEffects(false);tickEffects(false);b.hp===1&&b.poison===1",
    ),
  );
  assert.ok(g("endTurn();phase==='victory'&&!b.hp"));
});
test("Katana kontert einmal kostenlos beim Betreten eines Nachbarfelds", () => {
  const g = reconMatch();
  assert.ok(
    g(`a.w=1;a.ap=0;b.hp=b.maxHp=30;b.y=13;refreshRecon();phase="enemy";
 guardWalk(b,[{x:10,y:14}],"patrol");finish();b.hp<30&&b.bleed===2&&a.ap===0&&a.counters===1`),
  );
  assert.ok(g("!interrupt({u:b,p:[]})"));
});
test("Tür aufbrechen · Sicht frei, Gegner dahinter betäubt, Neustart schließt sie", () => {
  const g = reconMatch();
  assert.ok(
    g(
      `Object.assign(a,{x:15,y:11});Object.assign(b,{x:16,y:11});refreshRecon();const w=partition(a,b);w.door&&lineBlocked(a,b)&&!exposed(b)`,
    ),
  );
  assert.ok(
    g("breach();w.broken&&exposed(b)&&b.stunned&&a.ap===1&&!breachAt(a)"),
  );
  assert.ok(g("reset();!w.open&&!w.broken"));
});
test("Rettung · ein Einsatz pro Agent, nächste Runde handlungsfähig", () => {
  const g = reconMatch();
  assert.ok(
    g(
      `const v=people[1];Object.assign(v,{x:10,y:14,hp:0,down:1});revive();v.hp===4&&!v.ap&&!v.down&&a.ap===1`,
    ),
  );
  assert.ok(g("startTurn();v.ap===2"));
  assert.ok(g("v.hp=0;!rescueTarget(a)"));
});
test("Transporter · zwei Salven, Explosion am ganzen Fahrzeug, kein doppelter Schaden", () => {
  const g = campaignMatch(1);
  g(`const a=people[0],victim=people[4],car=propAt(9,2);Object.assign(a,{x:12,y:2,w:6,ammo:4,ap:2});Object.assign(victim,{x:10,y:4,hp:15,maxHp:15,waiting:false});
 const tank=fuelTarget(car,{x:9,y:2});`);
  assert.ok(
    g(
      "perform(plan(a,tank));finish();car.damage===1&&!car.wreck&&victim.hp===15",
    ),
  );
  assert.ok(g("blast(tank,'vehicle').damage.get(victim)===6&&victim.hp===15"));
  assert.ok(
    g(
      "perform(plan(a,tank));finish();car.wreck&&victim.hp===9&&!fuelTarget(car,tank)",
    ),
  );
});
test("Explosionen entfernen Möbel und damit ihre Deckung", () => {
  const g = campaignMatch(1);
  assert.ok(g("const chair=propAt(2,2);chair.t===11&&blocked(2,2)"));
  assert.ok(
    g("destroy({u:people[0]},chair,'frag');!propAt(2,2)&&!blocked(2,2)"),
  );
});

function insectMatch(kind, w, y = 11) {
  const g = reconMatch();
  g(`props=[]; rooms.clear(); boundaries.clear(); roofs.clear(); roofEdges.clear();
  Object.assign(a,{hp:30,maxHp:30,barrier:0,pace:6});
  Object.assign(b,{kind:${kind}, w:${w},ammo:capacity[${w}],hp:20,maxHp:20,ap:2,x:10,y:${y},pace:5});
  phase='enemy';refreshRecon();`);
  return g;
}

test("Syndikat · Fliege und Spinne erreichen hohe Kanten ohne Leiter", () => {
  const g = campaignMatch(0);
  g("const b=people[4], ledge={x:5,y:10}; Object.assign(b,{kind:4,x:4,y:10})");
  assert.ok(g("!canStep(b,ledge)&&path(b,ledge)?.length===1"));
  assert.ok(g("b.kind=7;path(b,ledge)?.length===1"));
  assert.ok(g("b.kind=6;path(b,ledge)?.length!==1"));
});
test("Syndikat · Fliege weicht nach dem Schuss aus und hat Abklingzeit", () => {
  const g = insectMatch(4, 3);
  assert.ok(
    g(
      "perform(plan(b,a));finish();dist(b,a)>4&&dist(b,a)<=4+3*Math.SQRT2&&readyIn(b)===2",
    ),
  );
  assert.ok(g("!tryEvade({u:b,target:a})"));
});
test("Syndikat · Wespe kündigt das Ziel an und ist nach dem Giftstachel verwundbar", () => {
  const g = insectMatch(5, 1);
  assert.ok(
    g("decideGuard(b,[a]);finish();incomingSting(a)&&a.hp===30&&b.ap===0"),
  );
  assert.ok(
    g(
      "turn++;b.ap=2;decideGuard(b,[a]);finish();!incomingSting(a)&&b.vulnerable&&a.poison===3&&a.hp===27&&dist(a,b)===1",
    ),
  );
  assert.equal(g("a.hp=14;huntBonus(b,a)"), 2);
});
test("Syndikat · Rauch unterbricht einen angekündigten Stachel auch ohne Testnebel", () => {
  const g = insectMatch(5, 1);
  g(
    "specialMove(b,'warn',a);finish();turn++;b.ap=2;clouds=[{x:10,y:13}];recon=null",
  );
  assert.equal(g("watchTargets(b).length"), 0);
  assert.ok(
    g(
      "decideGuard(b,watchTargets(b));!b.sting&&!motion&&a.hp===30&&readyIn(b)===3",
    ),
  );
});
test("Syndikat · Chitin hält einmal pro Runde, Ansturm zerbricht eine Kiste", () => {
  const g = insectMatch(6, 2);
  assert.ok(g("wound(b,3)===1&&wound(b,3)===3"));
  assert.equal(g("turn++;wound(b,3)"), 1);
  assert.ok(
    g(
      "props=[{x:10,y:13,w:1,d:1,t:3,hp:1,i:8}];decideGuard(b,[a]);finish();!props.length&&b.y===14&&a.y===16&&a.hp===27",
    ),
  );
});
test("Syndikat · Spinnennetze stoppen beim Eintritt, bremsen einen Zug und brennen", () => {
  const g = insectMatch(7, 3);
  assert.ok(
    g(
      "decideGuard(b,[a]);finish();webs.length===9&&movePace(a)===3&&plan(a,{x:10,y:19}).cost===2",
    ),
  );
  assert.ok(g("a.y=17;!rangeFor(a,2).some(f=>sameTile(f,{x:10,y:15}))"));
  assert.ok(g("fires=[{x:10,y:16,expires:turn+2}];!webAt({x:10,y:16})"));
  assert.ok(g("startTurn();webs.length===8"));
  assert.equal(g("startTurn();webs.length"), 0);
});
test("Syndikat · Laufkäfer sprintet ohne AP-Verbrauch, nur einmal", () => {
  const g = insectMatch(8, 6, 8);
  assert.ok(
    g("decideGuard(b,[a]);finish();readyIn(b)===3&&b.ap===2&&dist(b,a)<7"),
  );
  assert.ok(g("decideGuard(b,[a]);finish();b.ap<2"));
});
test("Syndikat · Hirschkäfer koordiniert Feuer und verliert die Markierung im Spielerzug", () => {
  const g = insectMatch(9, 3);
  assert.ok(
    g(
      "const ally=people[5];Object.assign(ally,{x:11,y:11,kind:8,waiting:false,hp:10,ap:2,w:3,ammo:2});commandBonus(ally)===5",
    ),
  );
  assert.ok(
    g(
      "const baseChance=plan(ally,a).chance;decideGuard(b,[a]);finish();a.designated&&plan(ally,a).chance>baseChance",
    ),
  );
  assert.ok(g("startTurn();!a.designated"));
});
test("Syndikat · Schutzstellung gilt nur frontal, Betäubung hebt sie auf", () => {
  const g = insectMatch(10, 2);
  g(
    "const ally=people[5];Object.assign(ally,{x:10,y:10,hp:10});decideGuard(b,[a]);finish()",
  );
  assert.ok(g("cover(a,b)===40&&cover(a,ally)===40&&!pullDestination(a,b)"));
  assert.equal(g("cover({x:5,y:11},b)"), 0);
  assert.equal(g("inflict(b,'stun');cover(a,ally)"), 0);
});
test("Syndikat · Wachen wägen den Schaden eines Ölfasses gegen Eigenbeschuss ab", () => {
  const g = insectMatch(4, 3);
  assert.ok(
    g(
      "const barrel={x:11,y:15,w:1,d:1,t:4,i:9,hp:1};props=[barrel];let action;explosiveShot(b,[a],(n,f)=>action=f);!!action",
    ),
  );
  assert.ok(
    g(
      "Object.assign(people[5],{x:12,y:15,hp:10});action=null;explosiveShot(b,[a],(n,f)=>action=f);!action",
    ),
  );
});
test("Syndikat · ein Leibwächter läuft zwischen Schützen und angeschlagenen Verbündeten", () => {
  const g = insectMatch(10, 2);
  g(
    "b.x=12;const ally=people[5];Object.assign(ally,{x:10,y:10,hp:3,maxHp:12,waiting:false});decideGuard(b,[a]);finish()",
  );
  assert.ok(g("b.x===10&&b.y===11&&b.ap===1"));
  assert.ok(g("decideGuard(b,[a]);finish();cover(a,ally)===40"));
});

test("Spezieskräfte kosten genau 1 AP, treffen passende Ziele und sind je Einsatz einmalig",()=>{
  for(let k=0;k<8;k++){
    const run=match();
    run(`
      team=[];props=[];roofs.clear();rooms.clear();boundaries.clear();
      people.forEach((v,i)=>Object.assign(v,{x:10,y:i,hp:10,maxHp:10,waiting:false}));
      const a=people[0], b=people[4];
      Object.assign(a,{kind:${k},x:2,y:2,mods:bonuses({perks:[182+${k}]})});
      Object.assign(people[1],{x:2,y:3});
      Object.assign(b,{kind:4,x:4,y:2});
      const box={x:3,y:3,t:3,w:1,d:1,hp:1};props.push(box);
      const f=[2,7].includes(a.kind)?a:[1,3].includes(a.kind)?b:{x:3,y:2};
      const valid=powerPlan(a,f);
      mode='power';
    `);
    assert.equal(run("valid.error"),undefined);
    assert.equal(run("a.ap"),2);
    run("command(f);finish()");
    assert.equal(run("a.ap===1&&a.spent&&!!powerPlan(a,f).error"),true);
    assert.equal(run([
      "a.x===3&&b.hp===7&&b.x===5",
      "a.x===3&&b.hp===6&&b.bleed===2",
      "a.barrier===4&&people[1].barrier===4&&!people[2].barrier",
      "b.hp===6&&b.stunned",
      "a.x===3&&clouds.some(p=>p.x===2&&p.y===2)",
      "b.pinned===1&&b.hp===10",
      "b.hp===7&&!props.includes(box)",
      "b.tagged&&!people[5].tagged"
    ][k]),true,"Kraft "+k);
  }
});

function mercenaryMatch(){
  const g=terminalMatch();
  g(`
    launchMission=()=>{
      team=run.squad;
      loadout=team.map(a=>[a.w,a.kit]);
      reset();
    };
    beginOperation(team,false,team.map(a=>182+a.kind),"dock",195);
    const leader=team[0], casualty=team[1], op=run.op;
    function promoteCrew(){
      for(const a of op.roster)while(a.offer)promote(a,a.offer[0]);
    }
    function debrief(){
      living(false).forEach(v=>v.hp=0);
      settleOperation(true);
      setJob();
    }
  `);
  return g;
}

test("Operation · 100 Rufnamen, variable und reproduzierbare Einsatzfolgen",()=>{
  const g=mercenaryMatch();
  assert.ok(g("new Set(callsigns).size===100&&callsigns.length===100"));
  assert.ok(g(`Array.from({length:500},(_,i)=>{
    const rows=itinerary(i+1,routeAreas[i%3]);
    return rows.length===6&&rows[5].type==="boss"&&rows[0].area===routeAreas[i%3]&&
      JSON.stringify(rows)===JSON.stringify(itinerary(i+1,routeAreas[i%3]))&&
      new Set(rows.map(a=>a.code)).size===6&&new Set(rows.map(a=>a.type)).size===5&&
      new Set(rows.map(a=>a.area)).size===5&&new Set(recruit().map(a=>a.name)).size===4
  }).every(Boolean)`));
});
test("Operation · reale Wiederbelebung, genau eine Pause und bleibender Verlust",()=>{
  const g=mercenaryMatch();
  g(`
    const a=people[0],b=people[1],c=people[2],deadName=team[2].name;
    const f=cardinal.map(([dx,dy])=>({x:a.x+dx,y:a.y+dy})).find(f=>!blocked(f.x,f.y)&&!high(f)&&passage(a,f)&&!wallTrace(a,f,true));
    Object.assign(b,f,{hp:0,down:1});
    revive();wound(c,100);
  `);
  assert.ok(g("b.hp>0&&b.revived&&a.fieldXP===15"));
  g("debrief()");
  assert.ok(g("op.active.length===2&&casualty.rest===1&&op.graves[0].name===deadName&&leader.xp===113"));
  g("selectMember(op,casualty);promoteCrew();leaveBase()");
  assert.ok(g("op.hq&&!op.active.includes(casualty.name)"));
  g("hire(op,op.market[0],op.market[0].ids[0]);hire(op,op.market[0],op.market[0].ids[1]);leaveBase()");
  assert.ok(g("!op.hq&&op.credits<0&&!team.includes(casualty)&&team.length===4"));
  g("debrief()");
  assert.ok(g("!casualty.rest&&casualty.xp===98&&op.roster.includes(casualty)&&!op.roster.some(a=>a.name===deadName)"));
  assert.ok(g("!op.market.some(a=>a.name===deadName)&&op.credits>0"));
});
test("Operation · Beute, Einbau, Beförderung und Wiederherstellung ohne Neuwürfeln",()=>{
  const g=mercenaryMatch();
  g(`
    const a=people[0],cache=caches[0];Object.assign(a,{x:cache.x,y:cache.y});
    interact();debrief();
  `);
  assert.ok(g("op.parts===1+cache.parts&&op.credits===130+cache.credits&&leader.xp===110"));
  assert.ok(g("op.stash[cache.gearDrop]===1&&equipLoot(op,leader,cache.gearDrop)&&!equipLoot(op,casualty,cache.gearDrop)"));
  assert.ok(g("equipLoot(op,leader,-1)&&!equipLoot(op,leader,-1)&&equipLoot(op,leader,cache.gearDrop)"));
  assert.ok(g("installUpgrade(op,leader,0)&&!installUpgrade(op,leader,0)&&leader.life===leader.hp+3"));
  assert.ok(g("const t=operationJSON(),copy=restoreOperation(JSON.parse(t));JSON.stringify(copy.op.roster[0].offer)===JSON.stringify(leader.offer)"));
  assert.ok(g("copy.squad[0].module===cache.gearDrop&&bonuses(copy.squad[0])[salvageItems[cache.gearDrop][2]]>=salvageItems[cache.gearDrop][3]"));
  assert.ok(g("copy.squad[0]===copy.op.roster[0]&&maxLife(copy.squad[0])===leader.hp+3"));
  assert.throws(()=>g('const bad=JSON.parse(t);bad.op.roster[0].name="<img>";restoreOperation(bad)'));
  assert.throws(()=>g('const bad2=JSON.parse(t);bad2.op.active[0]=bad2.op.active[1];restoreOperation(bad2)'));
  assert.ok(g("promoteCrew();leaveBase();people[0].maxHp===maxLife(leader)&&people[0].maxHp>=leader.hp+3&&people[0].hp===people[0].maxHp&&leader.perks.length===2"));
  assert.ok(g("people[4].mods.aim===2&&people[4].maxHp===health[people[4].kind]+1+(people[4].officer?2:0)"));
});
test("Operation · zweites K. o. und Niederlage lassen keinen Wiedereinstieg zu",()=>{
  const g=mercenaryMatch();
  assert.ok(g("people[0].revived=true;wound(people[0],100);debrief();op.graves[0].name===leader.name&&!op.roster.includes(leader)"));
  const lost=mercenaryMatch();
  assert.ok(lost('living(true).forEach(u=>wound(u,100));settleOperation(false);op.result==="lost"&&op.graves.length===4&&!op.hq'));
});
test("Operation · auch der letzte Überlebende darf pausieren, vier Ersatzverträge sind möglich",()=>{
  const g=mercenaryMatch();
  g(`
    people[0].revived=true;
    people.slice(1,4).forEach(v=>wound(v,100));
    debrief();
    run=restoreOperation(JSON.parse(operationJSON()));
    const base=run.op;
    promote(base.roster[0],base.roster[0].offer[0]);
  `);
  assert.ok(g("base.graves.length===3&&base.active.length===0&&base.market.length===4"));
  assert.ok(g("base.market.slice().every(c=>hire(base,c,c.ids[0]))&&base.active.length===4"));
  assert.ok(g("leaveBase();base.credits===-210&&!base.hq&&base.roster[0].rest===1"));
});
test("Operation · wirksame Waffenumbauten für alle zehn Primärwaffen",()=>{
  const g=mercenaryMatch();
  assert.ok(g(`debrief();op.credits=1000;op.parts=20;
    Array.from({length:10},(_,w)=>{
      leader.w=w;leader.upgrades=[];
      if(!installUpgrade(op,leader,2))return false;
      const mods=bonuses(leader);
      if(w===7||w===9){
        const area={damage:new Map([[people[0],5],[people[4],5]])};
        tuneBlast(area,mods.blast,false);
        return area.damage.get(people[4])===6&&area.damage.get(people[0])===5;
      }
      return w<2?mods.dmg===1:mods.aim===10;
    }).every(Boolean)`));
});
test("Operation · Panzerung bleibt bis zum ersten Treffer, Mantis wechselt bei Dritteln",()=>{
  const g=mercenaryMatch();
  g(`op.index=3;setJob();applyThreat();const guard=people[4];guard.kind=4;startTurn()`);
  assert.ok(g("guard.barrier===1&&wound(guard,2)===1"));
  assert.ok(g("startTurn();guard.barrier===0"));
  assert.ok(g('[45,55].every(maxHp=>["Jagd","Duell","Raserei"].every((p,i)=>bossPhase({maxHp,hp:Math.floor(maxHp*(3-i)/3)})===p))'));
});
test("Operation · unterbesetztes HQ aus 0.10.0 erhält genau ein ergänzendes Angebot",()=>{
  const g=mercenaryMatch();
  g(`people[0].revived=true;people.slice(1,4).forEach(v=>wound(v,100));debrief();
    const old=JSON.parse(operationJSON());old.op.market.pop();
    run=restoreOperation(old);`);
  assert.ok(g("run.op.market.length===4&&old.op.market.every((a,i)=>a.name===run.op.market[i].name)"));
  assert.ok(g("restoreOperation(JSON.parse(operationJSON())).op.market.length===4"));
});
test("Diagonaler Nahkampf um eine Containerecke kostet nur den Angriff",()=>{
  const g=terminalMatch();
  g(`const a=people[0], b=people[4];Object.assign(a,{x:7,y:8,w:1,kit:2,ap:1,mods:{}});
    Object.assign(b,{x:8,y:7,hp:30});resetRecon();`);
  assert.ok(g("propAt(7,7).t===4&&!diagonalStrike(a,b)"));
  g("props=props.filter(o=>o.x!==7||o.y!==7);resetRecon()");
  assert.ok(g("high({x:8,y:8})&&diagonalStrike(a,b)&&plan(a,b).cost===1&&!kitPlan(a,b).error"));
  assert.ok(g("!diagonalStrike(a,{x:8,y:9})"));
  assert.ok(g("perform(plan(a,b));finish();a.x===7&&a.y===8&&a.ap===0&&b.hp<30"));
});
test("Nahkampf um RELAY, keine Schläge durch zwei Hindernisse oder Wände",()=>{
  const g=reconMatch();
  g(`Object.assign(a,{x:15,y:8,w:0,ap:1,kit:2});Object.assign(b,{x:16,y:7});
     props=[];resetRecon()`);
  assert.ok(g("roomAt({x:16,y:8})&&diagonalStrike(a,b)&&plan(a,b).cost===1&&plan(a,b).p.length===0"));
  assert.ok(g("!diagonalStrike(a,{x:16,y:9})"));
  assert.ok(g("props.push({x:15,y:7,t:1,w:1,d:1});!diagonalStrike(a,b)&&!!plan(a,b).error&&!!kitPlan(a,b).error"));
});
test("Diagonaler Konter und Anlauf bis zur ersten erreichbaren Ecke",()=>{
  const g=reconMatch();
  g("a.w=1;b.hp=30;b.x=12;b.y=14;refreshRecon()");
  assert.ok(g("plan(a,b).p.length===1"));
  assert.ok(g('b.x=11;refreshRecon();phase="enemy";interrupt({u:b,p:[]})&&motion.counter'));
});

test("Kakerlake · Biss verlangsamt genau einen Zug, Verwundete nehmen mehr Schaden",()=>{
  const g=insectMatch(11,0,14);
  assert.ok(g("plating(b)===1 && plan(b,a).damage===3"));
  assert.ok(g("decideGuard(b,[a]);finish(); a.bit && movePace(a)===4 && plan(b,a).damage===4"));
  assert.ok(g("startTurn();movePace(a)===4"));
  assert.ok(g("endTurn();movePace(a)===6"));
});
test("Marienkäfer · der Aufwärtshaken folgt einem Treffer am selben Gegner",()=>{
  const g=insectMatch(12,0,14);
  g("critOdds=()=>0");
  assert.ok(g("plating(b)===1 && plan(b,a).damage===4 && !plan(b,a).push"));
  assert.ok(g("decideGuard(b,[a]);finish();plan(b,a).damage===6 && plan(b,a).push"));
  assert.ok(g("decideGuard(b,[a]);finish();a.y===16 && a.hp===20"));
});
test("Libellendrohne · markiert, schützt und blendet, Polarfilter verhindert die Blendung",()=>{
  for(const [index,check] of ["a.designated","ally.ward && ally.barrier===4","a.blind"].entries()){
    const g=insectMatch(13,0);
    g("const ally=people[5];Object.assign(ally,{x:11,y:11,hp:3,ap:2,w:3,waiting:false});b.cycle="+index);
    assert.ok(g("decideGuard(b,[a]);finish();startTurn();"+check));
    assert.ok(g("endTurn(); !ally.ward && !ally.barrier && !a.blind && !a.designated"));
  }
  const g=insectMatch(13,0);
  assert.ok(g("a.mods=bonuses({perks:[192]});specialMove(b,'flash',a);finish();!a.blind"));
});
test("Hahn und Ente · Zielanalyse bricht Rüstung, Rauchpause heilt und entfernt Drohneneffekte",()=>{
  const g=insectMatch(11,0);
  g("phase='player';selected=0;a.kind=8;a.mods=bonuses({perks:[190]});b.plating=1");
  assert.ok(g("absorb(b,5,a,true)===3 && !powerPlan(a,b).error"));
  assert.ok(g("aimTile=b;usePower(b);finish();b.tagged && b.breached && absorb(b,5,a,true)===5"));
  assert.ok(g("endTurn();!b.breached"));
  g("startTurn();Object.assign(a,{kind:9,spent:false,hp:20,mods:bonuses({perks:[191]}),blind:true,designated:true,locked:true})");
  assert.ok(g("aimTile=a;usePower(a);finish();a.hp===23 && !a.blind && !a.designated && !a.locked"));
});
test("Durchdringung · alle zehn Waffen, Chitin, Sekundärangriff und additive Perks",()=>{
  const g=insectMatch(12,0);
  g("b.plating=1");
  for(let i=0;i<10;i++){
    assert.ok(g(`a.w=${i};a.mods=bonuses({perks:[206+a.w]});optionsFor(a,8+a.w).includes(206+a.w)&&absorb(b,6,a,true)===6&&absorb(b,6,a,false)===4`));
  }
  assert.ok(g("b.kind=6;a.mods=bonuses({perks:[193,209]});absorb(b,5,a,true)===5"));
  assert.ok(g("a.mods=bonuses({perks:[198]});a.mods.crit===15&&penetration(a)===2"));
});
test("Zufallspool · alle zehn Typen sind im Hafen und im Stadtviertel erreichbar",()=>{
  const g=insectMatch(11,0);
  g(`const terminal=${read("maps/terminal.json", "utf8")},neonMap=${read("maps/neon.json", "utf8")},glassMap=${read("maps/glass.json", "utf8")};`);
  for(const stage of [0,1])assert.ok(g(`new Set(Array.from({length:60},(_,i)=>variant(${stage},i+1).foes.map(f=>f.kind)).flat()).size===10`));
});
test("Spielstand · die beiden Vögel und Durchdringungsperks bleiben nach dem Laden erhalten",()=>{
  const g=mercenaryMatch();
  g(`Object.assign(leader,species[8],{perks:[190]});
     Object.assign(casualty,species[9],{perks:[191]});
     debrief();
     for(const member of [leader,casualty]){
       member.offer[1]=206+member.w;
       promote(member,member.offer[1]);
     }
     const reloadedCrew=restoreOperation(JSON.parse(operationJSON())).op.roster;`);
  assert.ok(g("reloadedCrew[0].kind===8 && reloadedCrew[1].kind===9 && reloadedCrew.slice(0,2).every(a=>bonuses(a).active && bonuses(a).piercing===2)"));
});

test("Maritime Infanterie und Krabbenwachen · Schiffspool, Ausrüstung, Panzer und Schutzstellung",()=>{
  const g=match();
  g(`const terminal=${read("maps/terminal.json","utf8")},neonMap=${read("maps/neon.json","utf8")},glassMap=${read("maps/glass.json","utf8")};`);
  assert.ok(g("Array.from({length:80},(_,i)=>variant(0,i+1,null,'ship')).every(m=>m.foes.length===6&&m.foes.filter(f=>f.kind===17&&f.w===0).length===2&&[14,15,16].every(k=>m.foes.some(f=>f.kind===k)))"));
  const weapons=g("Array.from(new Set(Array.from({length:100},(_,i)=>variant(0,i+1,null,'ship').foes.filter(f=>f.kind!==17).map(f=>f.w)).flat())).sort((a,b)=>a-b)");
  assert.equal(weapons.join(","),"0,1,2,3,4,5,6,7,8,9");
  assert.ok(g("Array.from({length:40},(_,i)=>variant(0,i+1,null,'dock')).every(m=>m.foes.every(f=>f.kind<14))"));
  g("team=[];props=[];roofs.clear();rooms.clear();boundaries.clear();people.forEach((v,i)=>Object.assign(v,{x:10,y:i,hp:10,maxHp:10,waiting:false}));const a=people[0],crab=people[4],fish=people[5];Object.assign(a,{x:2,y:4,w:3,ap:2});Object.assign(crab,{kind:17,x:4,y:4,w:0,ap:2,hp:15,maxHp:15,pace:3});Object.assign(fish,{kind:14,x:5,y:4,w:3,ap:2,hp:7,maxHp:7,pace:5})");
  assert.ok(g("plating(crab)===2&&plating(fish)===0&&shieldGuard(crab)&&pullDestination(a,crab)===null"));
  assert.ok(g("crab.screen={dx:-1,dy:0};protectedByGuard(a,crab)&&protectedByGuard(a,fish)&&cover(a,fish)===40"));
  assert.ok(g("Object.assign(a,{x:4,y:6});!protectedByGuard(a,fish)"));
  assert.ok(g("Object.assign(a,{x:3,y:4});plan(crab,a).damage===5"));
});
