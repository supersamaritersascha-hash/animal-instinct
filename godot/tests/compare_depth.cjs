// Run from the repository root. Compare the native camera with the live HTML source.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const dir=fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"depth-"));
const file=dir+"/result.json";
try {
 require("node:child_process").execFileSync(process.env.GODOT||"godot",["--headless","--path","godot","--script","res://tests/depth.gd","--",file],{stdio:"inherit"});
 const rows=JSON.parse(fs.readFileSync(file));
 const env={pier:JSON.parse(fs.readFileSync("maps/terminal.json")),rows};
 const result=vm.runInNewContext(`
 const {min,max,abs,round}=Math, people=[],selected=0,groundView=false;
 ${fs.readFileSync("src/movement.js","utf8")}
 ${fs.readFileSync("src/render/architecture.js","utf8")}
 rebuildRoofs();
 const boxes=pier.cargo.filter(a=>a[2]<=2).map(([x,y,t,w=1,d=1])=>({x,y,t,w,d}));
 let last=-1;
 rows.map(([turn,x,y,h])=>{
  if(last!==turn){
   last=viewTurn=turn;
   structures=boxes.map(o=>solidBounds(o,54)).concat(pier.buildings.map(o=>solidBounds(o,92)));
  }
  const v={x,y,deck:h===2};
  return [turn,x,y,h,...pos(v),masksFor(v).map(m=>m.outline)];
 })`,env);
 for(let i=0;i<rows.length;i++)assert.deepEqual(rows[i],JSON.parse(JSON.stringify(result[i])));
 console.log("Matched HTML projection and masks for "+rows.length+" positions.");
} finally {fs.rmSync(dir,{recursive:true,force:true})}
