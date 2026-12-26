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
    document: { getElementById: () => ({ getContext() {} }) },
    Image: class {},
    home() {},
    cards() {},
    refreshActions() {},
    sfx() {},
    tip() {},
    playSample() {},
    camera() {},
    setTimeout() {},
    yellow: "",
    ink: "",
    cyan: "",
    red: "",
    names: JSON.parse(read("data/catalog.json")).names,
    Math,
    dlg: null,
  };
  vm.createContext(env);
  const source = [
    "state",
    "movement",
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
test("Granaten verbrauchen beim Markieren nichts und warnen vor Verbündeten", () => {
  const run = match();
  run("selectGrenade('frag');command(people[7]);command(people[0])");
  assert.ok(run("stock.frag===1&&people[0].ap===2&&aimTile.x===2"));
  assert.match(run("warning(blast(aimTile,mode))"), /ACHTUNG/);
  run("command(aimTile);finish()");
  assert.ok(run("people[0].hp===9&&stock.frag===0&&people[0].ap===1"));
  run(
    "reset();choose(1);selectGrenade('frag');command(people[5]);command(aimTile);finish()",
  );
  assert.ok(run("people[5].hp===4&&!propAt(7,4)&&stock.smoke===1"));
});
test("Rauch sperrt Sicht in beiden Richtungen bis zum Rundenwechsel", () => {
  const run = match();
  run(
    "choose(3);const a=people[3],b=people[7];selectGrenade('smoke');command({x:7,y:8});command(aimTile);finish()",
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
  assert.match(run("describe(q)"), /ACHTUNG! Rocco −6/);
  run("perform(q);finish()");
  assert.equal(run("people[0].hp"), 7);
});
