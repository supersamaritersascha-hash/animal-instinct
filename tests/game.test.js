import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { route } from "../src/combat/route.js";
const start = { x: 0, y: 0 },
  end = { x: 2, y: 0 };
const outside = (x, y) => x < 0 || y < 0 || x >= 12 || y >= 12;
test("Nahkampf endet vor dem Gegner", () =>
  assert.deepEqual(route(start, end, true, outside), [{ x: 1, y: 0 }]));
test("Umweg um eine Kiste ohne diagonales Abkürzen", () =>
  assert.equal(
    route(start, end, false, (x, y) => outside(x, y) || (x === 1 && y === 0))
      .length,
    4,
  ));
test("Eingeschlossene Figur", () =>
  assert.equal(
    route(start, end, false, () => true),
    null,
  ));
test("Freie Startfelder", () => {
  const { units, cargo, lights } = JSON.parse(readFileSync("maps/pier09.json"));
  assert.equal(new Set(units.map(String)).size, 8);
  for (const [x, y] of units)
    assert.ok(
      !outside(x, y) &&
        ![...cargo, ...lights].some(
          ([a, b, t, w = 1, d = 1]) =>
            x >= a && x < a + w && y >= b && y < b + d,
        ),
    );
});
test("Offlineversion enthält alle acht Bilder, beide Schriften und gültiges JavaScript", () => {
  const html = readFileSync("dist/index.html", "utf8");
  assert.equal(html.match(/base64,/g).length, 10);
  assert.ok(!html.includes("@@"));
  new Function(html.split("<script>")[1].split("</script>")[0]);
});

test("Vier modulare Gebiete sind reproduzierbar, frei zugänglich und variieren",()=>{
  const read=p=>readFileSync(p,"utf8");
  const steps=[[1,0],[0,1],[-1,0],[0,-1]];
  const generate=Function("terminal","neonMap","cardinal",read("src/blocks.js")+";return modularMap")(
    JSON.parse(read("maps/terminal.json")),JSON.parse(read("maps/neon.json")),steps);
  for(const area of ["dock","neon","park","hall"]){
    const layouts=new Set();
    for(let i=1;i<=50;i++){
      const m=generate(area,i);
      if(i===1)assert.deepEqual(m,generate(area,i));
      layouts.add(JSON.stringify(m.cargo));
      const n=m.size,solid=new Set(m.lights.map(String)),doors=new Set(),rooms=new Map();
      for(const [x,y,t,w,d] of m.cargo)
        for(let a=x;a<x+w;a++)for(let b=y;b<y+d;b++){
          assert.ok(!solid.has(String([a,b])));
          solid.add(String([a,b]));
        }
      for(const r of m.buildings){
        for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.d;y++)rooms.set(String([x,y]),r);
        for(const [x,y,a,b] of r.doors){
          doors.add(String([x,y,x+a,y+b]));doors.add(String([x+a,y+b,x,y]));
        }
      }
      const queue=[m.units[0]],seen=new Set(queue.map(String));
      for(const [x,y] of queue)for(const [dx,dy] of steps){
        const a=x+dx,b=y+dy,id=String([a,b]);
        if(a<0||b<0||a>=n||b>=n||seen.has(id)||solid.has(id))continue;
        if(rooms.get(String([x,y]))!==rooms.get(id)&&!doors.has(String([x,y,a,b])))continue;
        seen.add(id);queue.push([a,b]);
      }
      assert.equal(seen.size+solid.size,n*n);
      const required=[...m.units,...m.supplies,...m.ladders.map(l=>l.slice(2))];
      if(area==="neon")required.push([16,9],[19,16]);
      assert.equal(new Set(required.map(String)).size,required.length);
      assert.ok(required.every(p=>seen.has(String(p))));
    }
    assert.equal(layouts.size,50);
  }
});

test("Schiffsdeck · 500 Varianten, freie Deckwege und eingerichtete Brücke",()=>{
  const read=p=>readFileSync(p,"utf8");
  const steps=[[1,0],[0,1],[-1,0],[0,-1]];
  const generate=Function("terminal","neonMap","cardinal",read("src/blocks.js")+";return modularMap")(
    JSON.parse(read("maps/terminal.json")),JSON.parse(read("maps/neon.json")),steps);
  const variants=new Set();
  for(let seed=1;seed<=500;seed++){
    const m=generate("ship",seed);
    assert.deepEqual(m,generate("ship",seed));
    const n=m.size,key=(x,y)=>x*n+y,deck=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&m.deckCells[key(x,y)];
    const solid=new Set(),rooms=new Map(),doors=new Set();
    for(const [x,y,t,w,d] of m.cargo)
      for(let a=x;a<x+w;a++)for(let b=y;b<y+d;b++){
        assert.ok(deck(a,b)&&!solid.has(key(a,b)));
        solid.add(key(a,b));
      }
    for(const r of m.buildings){
      for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.d;y++)rooms.set(key(x,y),r);
      for(const [x,y,a,b] of r.doors){
        assert.ok(!solid.has(key(x,y))&&!solid.has(key(x+a,y+b)));
        doors.add(String([x,y,x+a,y+b]));doors.add(String([x+a,y+b,x,y]));
      }
    }
    const queue=[m.units[0]],seen=new Set(queue.map(p=>key(...p)));
    for(const [x,y] of queue)for(const [dx,dy] of steps){
      const a=x+dx,b=y+dy,id=key(a,b);
      if(!deck(a,b)||seen.has(id)||solid.has(id))continue;
      if(rooms.get(key(x,y))!==rooms.get(id)&&!doors.has(String([x,y,a,b])))continue;
      seen.add(id);queue.push([a,b]);
    }
    assert.equal(seen.size+solid.size,m.deckCells.filter(Boolean).length);
    assert.equal(new Set([...m.units,...m.supplies].map(p=>key(...p))).size,12);
    for(const p of [...m.units,...m.supplies,...m.ladders.map(l=>l.slice(2))])assert.ok(seen.has(key(...p)));
    assert.equal(m.blocks.length,6);
    assert.equal(m.cargo.filter(p=>["shipConsole","shipHelm","shipChartDesk","shipRadio"].includes(p[5])).length,6);
    assert.ok(m.cargo.every(p=>p[5]!=="pallet"));
    for(const [x,y,dx,dy] of m.shipRails){assert.ok(deck(x,y));assert.ok(!deck(x+dx,y+dy));}
    variants.add(JSON.stringify(m.blocks));
  }
  assert.equal(variants.size,500);
});
