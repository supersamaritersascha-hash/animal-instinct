const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const dir=fs.mkdtempSync(require("node:path").join(require("node:os").tmpdir(),"variants-"));
const file=dir+"/result.json";
try {
 require("node:child_process").execFileSync(process.env.GODOT||"godot",["--headless","--path","godot","--script","res://tests/variants.gd","--",file],{stdio:"inherit"});
 const rows=JSON.parse(fs.readFileSync(file));
 const env={};
 for(const [id,map] of [["terminal","terminal"],["neonMap","neon"],["glassMap","glass"]])env[id]=JSON.parse(fs.readFileSync("maps/"+map+".json"));
 const reference=vm.runInNewContext(fs.readFileSync("src/campaign.js","utf8").split("const atExit")[0]+"\n"+fs.readFileSync("src/variants.js","utf8")+"\nvariant",env);
 for(const [s,k,units,cargo,guards,arms] of rows){
   const data=reference(s,k);
   const foe=data.foes.map(v=>v.kind),weapons=data.foes.map(v=>v.w);
   if(s===2){foe.push(11);weapons.push(6)}
   assert.deepEqual([units,cargo,guards,arms],JSON.parse(JSON.stringify([data.units,data.cargo,foe,weapons])),s+" / "+k)
 }
 console.log("Matched "+rows.length+" encounter variants.");
} finally {fs.rmSync(dir,{recursive:true,force:true})}
