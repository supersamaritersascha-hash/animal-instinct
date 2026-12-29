/*
 * Reproducible visual bridge: execute the browser game's own Canvas render
 * functions in an offscreen canvas. Godot consumes the resulting transparent
 * sprite sheets and scenery atlases, never the JS runtime or combat state.
 * Requires Node + @napi-rs/canvas (npm install --no-save @napi-rs/canvas).
 * Run from anywhere: node godot/tools/bake_visuals.cjs
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
// Isolate native canvas allocations so even the map process exits before the rigs start.
if(process.argv.includes("--campaign")&&!process.env.ANIMAL_RIG&&!process.env.ANIMAL_MAPS){
 const bake=(env)=>require("node:child_process").execFileSync(process.execPath,[__filename,"--campaign",...(env.ANIMAL_RIG?["--actors-only"]:[])],{stdio:"inherit",env:{...process.env,...env}});
 if(!process.argv.includes("--actors-only"))bake({ANIMAL_MAPS:"1"});
 for(let k=0;k<16;k++)bake({ANIMAL_RIG:String(k)});
 process.exit(0);
}
const {createCanvas, Image, loadImage, GlobalFonts} = require("@napi-rs/canvas");
const root = path.resolve(__dirname,"../..");
const supplement=process.argv.includes("--campaign");
const out = path.join(root,supplement?"godot/assets/campaign":"godot/assets/visual");
const temp = path.join(root,"godot/build/visual_raw");
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(temp,{recursive:true});
const read = p => fs.readFileSync(path.join(root,p),"utf8");
GlobalFonts.registerFromPath(path.join(root,"assets/fonts/BarlowCondensed_700Bold.ttf"),"hud");
GlobalFonts.registerFromPath(path.join(root,"assets/fonts/BarlowCondensed_700Bold_Italic.ttf"),"slash");
const nodeCanvas = (w,h) => createCanvas(w,h);
const target = createCanvas(320,300);
const document = { getElementById: () => target, createElement: () => createCanvas(1,1) };
const pier = JSON.parse(read("maps/terminal.json"));
const parts = [
  "state","mantis","movement","combat/equipment","combat/rules","render/draw",
  "render/equipment","render/pier","render/architecture","render/pose",
  "render/beetles","render/actors","render/tactics"
];
// No boot(), game event handlers, audio, or browser game loop are invoked.
const source = parts.map(p=>read("src/"+p+".js")).join("\n;\n")
 .replace("const recoil=v&&p.t", "if(u.breath!==undefined){gy+=2.1*sin(u.breath+side*.65);angle+=.085*sin(u.breath+side*.8);} const recoil=v&&p.t")
 .replace("const angle=-.2+2.32*p.cut", "const angle=-.2+(p.rest||0)*side+2.32*p.cut")
 .replace("const world=c;", "if(u.breath!==undefined)p.rest=.08*sin(u.breath-.4);const world=c;")
 .replace("canvas(660,540)","canvas(960,630)")
 .replace("c.clearRect(0,0,220,180)","c.clearRect(0,0,320,210)")
 .replace("c.translate(110,150)","c.translate(160,160)")
 .replace("mantisFig,-110,-150,220,180","mantisFig,-160,-160,320,210")
 .replace("const footBend = duck", "const footBend = (u.tuck||0)*(j>0?4:-15) + duck")
 .replace("const walkLean = walking ? 0.085 : 0;", "const walkLean = walking ? 0.085 : .105*(u.tuck||0);")
 .replace("y = -1 - (walking", "y = -1 - (u.tuck||0)*(j>0?5:10) - (walking")
 .replace("knee = -13 + y", "knee = -13 - (u.tuck||0)*2 + y")
 .replace("round(gait * 5 * j)","round(gait * 5 * j+(u.tuck||0)*(j>0?12:-3))")
 .replace("const rear = angle < -0.18 && lift > 0.25;",
          "const rear = !!u.renderRear || (angle < -0.18 && lift > 0.25);");
const atlasSource = read("src/main.js").split("async function boot()")[0];
const code = source+"\n"+atlasSource+"\n"+`
let run = null;
const extras=[];
const enemyArms=[3,1,2,3,6,3,2];
let sightProps=null;
async function loadSourceArt(){
  const local = p => loadImage(nodePath.join(root,p));
  const images=await Promise.all([
    local("assets/characters/torso.png"),local("assets/characters/rear.png"),
    local("assets/characters/insect.png"),local("assets/characters/mantis.png")
  ]);
  // Slicing goes through the original exact 0.8.1 alpha-key / atlas functions.
  sliceAtlas(images[0],faces);sliceAtlas(images[1],backs);
  for(let i=0;i<4;i++)for(let row=0;row<2;row++){
    const f=canvas(180,180);
    f.getContext("2d").drawImage(images[2],i*240,row*240,240,240,0,0,180,180);
    (row?insectBacks:insectFaces).push(f);
  }
  for(let row=0;row<2;row++){
    const f=canvas(180,180);f.getContext("2d").drawImage(images[3],720,row*240,240,240,0,0,180,180);
    if(row)mantisBack=f;else mantisFront=f;
  }
  for(let i=0;i<3;i++)for(let row=0;row<2;row++){
    const f=canvas(180,180);f.getContext("2d").drawImage(images[3],i*240,row*240,240,240,0,0,180,180);
    (row?insectBacks:insectFaces).push(f);
  }
}
function stage(data,n){
 for(const k of Object.keys(pier)) delete pier[k];
 Object.assign(pier,data);run={stage:n};rebuildRoofs();
}
function bakeGround(turnIndex){
 viewTurn=turnIndex; seed=59;groundView=false;people=[];
 props=pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d}));
 props.push(...pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})));
 floor(true);
 c=ground.getContext("2d");c.save();c.setTransform(1,0,0,1,0,0);c.translate(ground.width/2,ground.height/2-10);
 for(const o of props)if((o.t===3||o.t===4)&&onDisplay(o))oval("#060e2088",o.a,o.b+4,o.t===3?32:21,o.t===3?13:10);
 c.restore();c=ctx;
 return ground;
}
function roofDecorFor(o){
 const own=(x,y)=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.d;
 for(const f of roofs.values()){
   if(!own(f.x,f.y)||!onDisplay(f))continue;
   const [x,y]=pos(f);
   line("#fff1ac7a",1.5,x-51,y,x,y-21,x+51,y,x,y+21,x-51,y);
 }
 for(const [x,y,dx,dy] of pier.rails||[]){
   if(!own(x,y)||!roofs.has(x*size+y)||!onDisplay(roofs.get(x*size+y)))continue;
   const [a,b]=pos(roofs.get(x*size+y)),[u,v]=viewDelta(dx,dy),h=u-v,k=u+v;
   c.save();c.translate(a+h*27,b+k*12);c.transform(h,(-k*3)/7,0,1,0,0);
   rect(ink,-24,-21,48,22);rect("#45617a",-22,-19,44,17);
   rect("#182e45",-19,-15,38,10);
   for(let i=-16;i<=16;i+=8)rect("#364d63",i,-14,3,8);
   rect("#91acba",-23,-20,46,3);
   for(let i=-20;i<=20;i+=12)rect(yellow,i,-20,6,3);
   c.restore();
 }
}
function bakeProp(index,turnIndex,interior=false){
 viewTurn=turnIndex;groundView=interior;people=[];
 const all=props.concat(pier.buildings||[]);
 const o=all[index];
 if(interior&&!o.kind&&o.t!==11)return null;
 if(!o.kind&&!onDisplay(o))return null;
 const [a,b]=groundPos({x:o.x+(o.w-1)/2,y:o.y+(o.d-1)/2});
 if(!o.kind)projectProp(o);
 const padX=Math.ceil((o.w+o.d)*32+180),padY=Math.ceil((o.w+o.d)*18+250);
 const width=padX*2,height=padY*2;
 const layer=canvas(width,height);
 c=layer.getContext("2d");c.translate(padX-a,padY-b);
 if(o.kind)drawBuilding(o);else if(pier.theme==="garden"&&o.t<=2)gardenWalk(o);else prop(o);
 if(o.kind||o.t<=2){drawLadders(o);roofDecorFor(o);}
 c=ctx;
 return {layer,anchorX:padX,anchorY:padY};
}
function bakeActor(kind,back,isWalk,frame,action="",weaponOverride,angle,measure=false){
 c=ctx;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,target.width,target.height);
 // Render at 2x, using exactly the original composed hands, legs, armour and weapon.
 ctx.setTransform(2,0,0,2,target.width/2,target.height===420?320:230);
 const weapon=weaponOverride??[0,1,2,3,3,1,2,3][kind];
 const u={x:0,y:0,i:kind>=12?0:kind,kind:kind>=12?kind-8:kind,w:weapon,kit:0,dir:1,hp:10,duck:0,lean:0,raise:0,hurt:0,down:0,renderRear:back};
 people=[u];selected=0;marked=null;mode=null;aimTile=null;time=frame/4*Math.PI;
 // Override only the position and altitude, not the pose/rig.
 // World cell (9.5,9.5) projects to zero, and non-integer cells are at floor height.
 u.x=u.y=(size-1)/2;
 viewTurn=0;
 motion=isWalk?{u,p:[{x:10,y:10}],walk:frame/12*2*Math.PI,t:0}:null;
 if(action==="climb")motion={u,p:[{x:10,y:10}],walk:frame/12*2*Math.PI,t:0,climb:true};
 if(action==="attack"||action==="aim")motion={u,p:[],target:{x:10,y:10},t:action==="aim"?.20:frame/12*.80,angle:angle??(back?-.52:.16),primed:action==="aim"};
 if(action==="reload")motion={u,p:[],t:frame/10*.85,reload:true};

 if(action==="leap"){
    u.tuck=[0,.58,1,.62,0][frame];
    u.duck=[.68,.04,0,.03,.87][frame];
    if(kind===11)motion={u,p:[],to:{x:u.x+(back?-3:3),y:u.y-1},t:.64,landed:frame===0||frame===4};
 }
 if(action==="duck")u.duck=1;
 if(action==="left"||action==="right"){
  // Feet stay planted, weight on the near leg. Avoid a full-body tilt.
  u.lean=action==="left"?-.28:.28;
  u.duck=.24;
 }
 if(action==="pistol"){
  u.kit=1;motion={u,p:[],kit:1,t:frame/12*.88,v:{x:u.x+(back?-1:3),y:u.y-2,duck:0}};
 }
 if(action==="fall"){u.hp=0;u.down=frame/10;}
 if(kind===11){
    if(action==="idle"){time=frame*Math.PI/24;u.breath=time*4;}
    u.facing=back?[0,-1]:[1,0];
    if(action==="attack"||action==="slash")motion={u,p:[],special:action==="slash"?"Klingensturm":"Kreuzfeuer",tiles:[{x:u.x+(back?-1:3),y:u.y-2},{x:u.x+(back?-1:3),y:u.y-2}],t:frame/12*.8};
 }
 if(measure){
    const points=kind===11?[-1,1].map(side=>bossGun(u,side,motion.tiles[0]).slice(0,2)):
      [action==="pistol"?pistolPose(u,motion).tip:gunTip(u,motion)];
    // Crossbow bolts leave the top rail at (33,-5), above the gun bore.
    if(weapon===8&&action!=="pistol"){
      const {pitch,length}=gunPose(u,motion), scale=bodyScale[u.kind];
      points[0][0]+=scale*1.12*(2*length*cos(pitch)+4*sin(pitch));
      points[0][1]+=scale*1.10*(2*length*sin(pitch)-4*cos(pitch));
    }
    motion=null;people=[];
    return points.map(point=>point.map(v=>Math.round(v*100)/100));
 }
 if(kind===11)drawMantis(u);else sprite(u);
 motion=null;people=[];
 return target;
}
return {stage,loadSourceArt,bakeGround,bakeProp,bakeActor};
`;
const api=new Function("document","Image","pier","loadImage","nodePath","root","target",code)(document,Image,pier,loadImage,path,root,target);
function crop(canvas,ax,ay){
 const {width:w,height:h}=canvas;
 const rgba=canvas.getContext("2d").getImageData(0,0,w,h).data;
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(rgba[(y*w+x)*4+3]>1){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
 }
 if(r<l)return null;
 l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(w-1,r+2);b=Math.min(h-1,b+2);
 const small=createCanvas(r-l+1,b-t+1);
 small.getContext("2d").drawImage(canvas,l,t,small.width,small.height,0,0,small.width,small.height);
 return {canvas:small,dx:l-ax,dy:t-ay};
}
function pack(entries, prefix, maxWidth=1536,maxHeight=1536){
 // Pack all unique transparencies. Identical crates/barrels/lamps share a region.
 const unique=new Map();
 for(const e of entries){
  if(!e)continue;
  const png=e.canvas.toBuffer("image/png");
  const key=crypto.createHash("sha256").update(png).digest("hex");
  let dup=unique.get(key);
  if(!dup){dup={canvas:e.canvas,refs:[]};unique.set(key,dup);}
  dup.refs.push(e);
 }
 const sorted=[...unique.values()].sort((a,b)=>b.canvas.height-a.canvas.height);
 let sheet=createCanvas(maxWidth,maxHeight),page=0,x=2,y=2,row=0,usedX=0,usedY=0;
 function flush(){
  if(usedX===0)return;
  const trimmed=createCanvas(usedX+2,usedY+2);
  trimmed.getContext("2d").drawImage(sheet,0,0);
  if(supplement)fs.writeFileSync(path.join(out,prefix+"_"+page+".webp.bin"),trimmed.toBuffer("image/webp",100));
  else fs.writeFileSync(path.join(temp,prefix+"_"+page+".png"),trimmed.toBuffer("image/png"));
  page++;sheet=createCanvas(maxWidth,maxHeight);x=2;y=2;row=0;usedX=0;usedY=0;
 }
 for(const item of sorted){
  const w=item.canvas.width,h=item.canvas.height;
  if(w+4>maxWidth||h+4>maxHeight)throw Error("atlas entry exceeds size");
  if(x+w+2>maxWidth){x=2;y+=row+4;row=0;}
  if(y+h+2>maxHeight)flush();
  sheet.getContext("2d").drawImage(item.canvas,x,y);
  for(const e of item.refs){e.page=prefix+"_"+page+".webp";e.rect=[x,y,w,h];delete e.canvas;}
  row=Math.max(row,h);usedX=Math.max(usedX,x+w);usedY=Math.max(usedY,y+h);
  x+=w+4;
 }
 flush();
 return page;
}
(async()=>{
 await api.loadSourceArt();
 if(supplement){
  const rules=new Function(read("src/perks.js")+";return Array.from({length:182},(_,id)=>skill(id));")();
  const messages=new Function(read("src/comms.js").split("function incomingCall")[0]+";return dispatches")();
  const write=(name,obj)=>fs.writeFileSync(path.join(out,name+".json"),JSON.stringify(obj));
  if(!process.argv.includes("--actors-only")){
    require("./block_art.cjs")({createCanvas,crop,pack,write});
    const clean=JSON.parse(read("maps/terminal.json"));
    clean.cargo=[];clean.buildings=[];clean.lights=clean.lights.filter((_,i)=>![2,3,8].includes(i));
    api.stage(clean,0);
    for(let i=0;i<4;i++)fs.writeFileSync(path.join(out,"quay_"+i+".webp.bin"),api.bakeGround(i).toBuffer("image/webp",97));
    const avenue=JSON.parse(read("maps/neon.json"));
    avenue.cargo=[];avenue.buildings=[];
    api.stage(avenue,1);
    for(let i=0;i<4;i++)fs.writeFileSync(path.join(out,"avenue_"+i+".webp.bin"),api.bakeGround(i).toBuffer("image/webp",97));
    if(process.argv.includes("--blocks-only"))return;
  }
  const profiles=new Function(read("src/combat/syndicate.js").split("const insectAI")[0]+";return doctrines")();
  write("rules",{rules,messages,profiles});
  fs.copyFileSync(path.join(root,"assets/characters/pibbles.webp"),path.join(out,"pibbles.webp.bin"));
  if(!process.argv.includes("--actors-only"))for(const [n,map] of [[1,"neon"],[2,"glass"]]){
   const data=JSON.parse(read("maps/"+map+".json"));
   api.stage(data,n);
   const count=data.cargo.length+data.lights.length+data.buildings.length;
   const manifest={ground:[],props:[],interiors:[],data};
   for(let dir=0;dir<4;dir++){
    const g=api.bakeGround(dir),file=map+"_floor_"+dir+".webp";
    fs.writeFileSync(path.join(out,file+".bin"),g.toBuffer("image/webp",97));
    manifest.ground.push({file,dx:-g.width/2,dy:10-g.height/2,w:g.width,h:g.height});
    for(const inside of [false,true]){
     const row=[];
     for(let i=0;i<count;i++){
      const p=api.bakeProp(i,dir,inside);
      row.push(p?crop(p.layer,p.anchorX,p.anchorY):null);
     }
     (inside?manifest.interiors:manifest.props).push(row);
    }
   }
   pack(manifest.props.flat().concat(manifest.interiors.flat()),map,2048,2048);
   write(map,manifest);console.log("Prepared",map);
  }
  api.stage(JSON.parse(read("maps/terminal.json")),0);
  api.bakeGround(0);
  const arms=[[0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,9],[0,1,2,3,4,5,6,7,8,9],[3,6,8],[1,6],[2,5,0],[3,8,4],[6,2,3],[3,5,4],[2,3,5],[6]];
  arms.push(...arms.slice(0,4));
  if(process.env.ANIMAL_MAPS)return;
  for(const k of [Number(process.env.ANIMAL_RIG)]){
   if(k===11){target.width=640;target.height=420;}
   if(process.argv.includes("--cover")){
    const file=path.join(out,"rig_"+k+".json");
    const rows=JSON.parse(fs.readFileSync(file));
    for(const w of arms[k]){
     const frames=[];
     for(const back of [0,1])for(const key of ["left","right"]){
      rows[w][back][key]=[0,1].map(j=>{
       const f=crop(api.bakeActor(k,!!back,false,j,key,w),160,230);
       frames.push(f);return f;
      });
     }
     pack(frames,"stance_"+k+"_"+w,1024,1024);
    }
    write("rig_"+k,rows);
    console.log("Cover",k);
    continue;
   }
   const extra=process.argv.includes("--leaps");
   const fast=extra||(process.argv.includes("--markers")&&k!==11);
   const rows=fast?JSON.parse(fs.readFileSync(path.join(out,"rig_"+k+".json"))):{};
   for(const w of arms[k]){
   const moves=[];
   const jump=[{},{}];
   for(const back of [0,1]){
    const poses=back&&k!==11?{leap:5,duck:2,left:2,right:2}:{leap:5};
    for(const [pose,count] of Object.entries(poses)){
     jump[back][pose]=[];
     for(let j=0;j<count;j++){
      const frame=crop(api.bakeActor(k,!!back,false,j,pose,w),target.width/2,k===11?320:230);
      moves.push(frame);jump[back][pose].push(frame);
     }
    }
   }
   pack(moves,"leap_"+k+"_"+w,1536,1536);
   if(extra){for(const b of [0,1])Object.assign(rows[w][b],jump[b]);continue;}
   const falls=[];
   if(k>=4&&k<=11){
     for(let j=0;j<10;j++)falls.push(crop(api.bakeActor(k,false,false,j,"fall",w),target.width/2,k===11?320:230));
     pack(falls,"down_"+k+"_"+w);
   }
    const all=[],rig=[];
    for(const back of [0,1]){
     const row={};
     const counts={idle:3,walk:10,aim:1,attack:12,climb:10,reload:8,duck:2,left:2,right:2};
     if(k<4||k>=12)counts.pistol=12;
     if(k===11){counts.slash=12;counts.idle=12;}
     if(w>=2&&k!==11){counts.steep=12;counts.high=12;}
     for(const [a,count] of Object.entries(counts)){
      if((!back&&a==="climb")||(back&&["duck","left","right"].includes(a))||(w<2&&a==="reload")||(a==="steep"&&back)||(a==="high"&&!back))continue;
      const marked=a==="pistol"||(w>=2&&["attack","high","steep"].includes(a));
      if(fast&&!marked)continue;
      row[a]=[];
      for(let j=0;j<count;j++){
       const angle=a==="high"?-1.30:a==="steep"?1.25:undefined;
       const origins=marked?api.bakeActor(k,!!back,false,j,a==="pistol"?a:"attack",w,angle,true):null;
       if(fast){rows[w][back][a][j].tips=origins;continue;}
       const sample=api.bakeActor(k,!!back,a==="walk",j*(a==="walk"||a==="climb"?12/count:a==="reload"?10/count:1),angle===undefined?a:"attack",w,angle);
       const f=crop(sample,target.width/2,k===11?320:230);if(!f)throw Error([k,w,a,j].join("/"));
       if(origins)f.tips=origins;
       all.push(f);row[a].push(f);
      }
     }
     rig.push(row);
    }
    if(!fast){pack(all,"rig_"+k+"_"+w,2048,2048);rows[w]=rig;}
    for(const b of [0,1])Object.assign(rows[w][b],jump[b]);
    if(falls.length)for(const side of rows[w])side.fall=falls;
   }
   write("rig_"+k,rows);console.log("Prepared rig",k);
  }
  return;
 }
 const extraOnly=process.argv.includes("--gameplay-only");
 let manifest=extraOnly?JSON.parse(fs.readFileSync(path.join(out,"manifest.json"),"utf8")):{source:"HTML 0.8.1",ground:[],props:[],actors:[],actorScale:2};
 const allProps=[],inside=[];
 const n=pier.cargo.length+pier.lights.length+pier.buildings.length;
 manifest.interiors=[];
 for(let dir=0;dir<4;dir++){
  const g=api.bakeGround(dir);
  if(!extraOnly){
   const name="ground_"+dir;
   fs.writeFileSync(path.join(temp,name+".png"),g.toBuffer("image/png"));
   manifest.ground.push({file:name+".webp",dx:-g.width/2,dy:10-g.height/2,w:g.width,h:g.height});
   const defs=[];
   for(let i=0;i<n;i++){const p=api.bakeProp(i,dir);const asset=p?crop(p.layer,p.anchorX,p.anchorY):null;defs.push(asset);allProps.push(asset);}
   manifest.props.push(defs);
  }
  const cuts=[];
  for(let i=0;i<n;i++){const p=api.bakeProp(i,dir,true);const asset=p?crop(p.layer,p.anchorX,p.anchorY):null;cuts.push(asset);inside.push(asset);}
  manifest.interiors.push(cuts);
 }
 if(!extraOnly)console.log("Prop pages:",pack(allProps,"props"));
 console.log("Cutaway pages:",pack(inside,"inside"));
 manifest.actions=[];
 for(let kind=0;kind<8;kind++){
  const frames=[],byDir=[];
  if(!extraOnly){
   for(let back=0;back<2;back++){
    const idle=[],walk=[];
    for(let j=0;j<4;j++){const f=crop(api.bakeActor(kind,!!back,false,j),160,230);idle.push(f);frames.push(f);}
    for(let j=0;j<12;j++){const f=crop(api.bakeActor(kind,!!back,true,j),160,230);walk.push(f);frames.push(f);}
    byDir.push({idle,walk});
   }
   pack(frames,"actor_"+kind);manifest.actors.push(byDir);
  }
  const actions=[],actionFrames=[];
  for(let back=0;back<2;back++){
   const row={};
   for(const [action,n] of [["aim",1],["attack",12],["reload",10],["climb",12]]){
    // Reload is only meaningful for firearm species, and climbing always shows original back art.
    if(action==="reload"&&[0,1,5].includes(kind))continue;
    if(action==="climb"&&back===0)continue;
    const frames=[];
    for(let j=0;j<n;j++){const f=crop(api.bakeActor(kind,!!back,false,j,action),160,230);frames.push(f);actionFrames.push(f);}
    row[action]=frames;
   }
   actions.push(row);
  }
  pack(actionFrames,"action_"+kind,1536,1536);manifest.actions.push(actions);
  console.log("Actor action frames",kind,actionFrames.length);
 }
 fs.writeFileSync(path.join(out,"manifest.json"),JSON.stringify(manifest));
 // Compact the atlas with WebP, retaining alpha and exact asset geometry.
 const {execFileSync}=require("node:child_process");
 execFileSync("python",["-c",`from PIL import Image
from pathlib import Path
src=Path(${JSON.stringify(temp)})
out=Path(${JSON.stringify(out)})
for p in src.glob("*.png"):
 im=Image.open(p).convert("RGBA")
 im.save(out/(p.stem+".webp"),"WEBP",lossless=True,method=6)
`],{stdio:"inherit"});
 console.log("Finished",n,"original props per angle, 256 actor frames.");
})().catch(err=>{console.error(err);process.exit(1)});
